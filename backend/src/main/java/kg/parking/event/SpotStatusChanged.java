package kg.parking.event;

import kg.parking.dto.SpotResponse;

public record SpotStatusChanged(
        Long lotId,
        SpotResponse spot
) {
}
