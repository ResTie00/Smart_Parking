package kg.parking.dto;

import kg.parking.entity.ParkingLot;

public record LotResponse(
        Long id,
        String name,
        Double latitude,
        Double longitude,
        long totalSpots,
        long freeSpots
) {
    public static LotResponse from(ParkingLot lot, long totalSpots, long freeSpots) {
        return new LotResponse(
                lot.getId(),
                lot.getName(),
                lot.getLatitude(),
                lot.getLongitude(),
                totalSpots,
                freeSpots
        );
    }
}
