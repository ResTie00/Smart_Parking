package kg.parking.frame;

import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

@Component
class InMemoryFrameStore implements FrameStore{

    private final Map<Long, Frame> frameStore = new ConcurrentHashMap<>();

    @Override
    public void save(Long lotId, byte[] jpeg) {
        frameStore.put(lotId, new Frame(jpeg, Instant.now()));
    }

    @Override
    public Optional<Frame> find(Long lotId) {
        return Optional.ofNullable(frameStore.get(lotId));
    }
}
