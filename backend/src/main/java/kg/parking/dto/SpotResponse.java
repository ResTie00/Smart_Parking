package kg.parking.dto;

import kg.parking.entity.ParkingSpot;
import kg.parking.entity.SpotStatus;

import java.time.Instant;

public record SpotResponse(
        Long id,
        String label,
        SpotStatus status,
        Double confidence,
        Instant updatedAt,
        Instant statusSince,
        Double posX,
        Double posY
) {
    public static SpotResponse from(ParkingSpot spot) {
        return new SpotResponse(
                spot.getId(),
                spot.getLabel(),
                spot.getStatus(),
                spot.getConfidence(),
                spot.getUpdatedAt(),
                spot.getStatusSince(),
                spot.getPosX(),
                spot.getPosY()
        );
    }
}
