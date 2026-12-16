package kg.parking.replay;

import kg.parking.dto.SpotEvent;
import kg.parking.frame.FrameStore;
import kg.parking.service.EventService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.io.ClassPathResource;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.io.InputStream;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Проигрывает по кругу записанный прогон модели (inference/tools/record_replay.py) вместо живого run.py.
 * Включается свойством replay.enabled=true. Одновременно с run.py не запускать: оба шлют события одной парковке.
 */
@Slf4j
@Service
@RequiredArgsConstructor
@ConditionalOnProperty(name = "replay.enabled", havingValue = "true")
class ReplayService {

    private static final String REPLAY_DIR = "replay/lot2/";

    private final ObjectMapper objectMapper;
    private final EventService eventService;
    private final FrameStore frameStore;

    @Value("${replay.interval-ms:3000}")
    private long intervalMs;

    private ReplayTimeline timeline;
    private List<byte[]> images;
    private int index = 0;

    // таймер работает в другом потоке и может сработать раньше, чем закончится start()
    private volatile boolean ready = false;

    @EventListener(ApplicationReadyEvent.class)
    public void start() throws IOException {
        timeline = objectMapper.readValue(readResource("timeline.json"), ReplayTimeline.class);

        images = new ArrayList<>();
        for (ReplayFrame frame : timeline.frames()) {
            images.add(readResource(frame.frame()));
        }

        timeline.initial().forEach(this::send);

        log.info("Повтор: {} кадров, интервал {} мс", images.size(), intervalMs);
        ready = true;
    }

    @Scheduled(initialDelayString = "${replay.interval-ms:3000}", fixedDelayString = "${replay.interval-ms:3000}")
    public void tick() {
        if (!ready) {
            return;
        }

        // индекс сдвигаем сразу: при ошибке повтор пойдёт дальше, а не застрянет на этом кадре
        int current = index;
        index = (index + 1) % images.size();

        for (ReplayEvent event : timeline.frames().get(current).events()) {
            try {
                send(event);
            } catch (RuntimeException e) {
                log.warn("Повтор: кадр {}, событие места {} не применено", current, event.spotId(), e);
            }
        }
        frameStore.save(timeline.lotId(), images.get(current));
    }

    // Время события — текущее: в записи его нет, а события не новее последнего EventService отбрасывает
    private void send(ReplayEvent event) {
        eventService.apply(new SpotEvent(timeline.lotId(), event.spotId(), event.status(),
                event.confidence(), OffsetDateTime.now()));
    }

    // Через поток, а не getFile(): внутри собранного jar файлов нет
    private static byte[] readResource(String name) throws IOException {
        try (InputStream in = new ClassPathResource(REPLAY_DIR + name).getInputStream()) {
            return in.readAllBytes();
        }
    }
}
