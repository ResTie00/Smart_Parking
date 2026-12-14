package kg.parking.frame;

import java.time.Instant;

public record Frame(
        byte[] jpeg,
        Instant receivedAt
) {
}
