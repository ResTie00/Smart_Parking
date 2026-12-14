package kg.parking.service;

import kg.parking.event.SpotStatusChanged;
import kg.parking.repository.ParkingLotRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Service
@RequiredArgsConstructor
public class StreamService {

    private static final long EMITTER_TIMEOUT_MS = 30 * 60_000L;

    private final ParkingLotRepository lotRepository;

    private final Map<Long, Set<SseEmitter>> subscribers = new ConcurrentHashMap<>();

    public SseEmitter subscribe(Long lotId) {
        if (!lotRepository.existsById(lotId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Парковка не найдена: " + lotId);
        }

        SseEmitter emitter = new SseEmitter(EMITTER_TIMEOUT_MS);

        Set<SseEmitter> emitters = subscribers.computeIfAbsent(lotId, id -> ConcurrentHashMap.newKeySet());
        emitters.add(emitter);

        Runnable cleanup = () -> removeSubscriber(lotId, emitter);
        emitter.onCompletion(cleanup);
        emitter.onTimeout(() -> {
            cleanup.run();
            emitter.complete();
        });
        emitter.onError(e -> cleanup.run());

        return emitter;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void broadcast(SpotStatusChanged event) {
        Long lotId = event.lotId();
        Set<SseEmitter> emitters = subscribers.get(lotId);

        if (emitters == null || emitters.isEmpty()) {
            return;
        }

        for (SseEmitter emitter : emitters) {
            try {
                emitter.send(SseEmitter.event()
                        .name("spot")
                        .data(event.spot()));
            } catch (IOException | IllegalStateException e) {
                removeSubscriber(lotId, emitter);
            }
        }
    }

    private void removeSubscriber(Long lotId, SseEmitter emitter) {
        Set<SseEmitter> emitters = subscribers.get(lotId);
        if (emitters != null) {
            emitters.remove(emitter);
        }
    }
}
