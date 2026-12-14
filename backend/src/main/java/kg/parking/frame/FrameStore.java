package kg.parking.frame;

import java.util.Optional;

public interface FrameStore {
    void save(Long lotId, byte[] jpeg);
    Optional<Frame> find(Long lotId);
}
