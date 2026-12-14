package kg.parking.dto;

import kg.parking.entity.ParkingLot;

public record LotResponse(
        Long id,
        String name,
        Double latitude,
        Double longitude
) {
    public static LotResponse from(ParkingLot lot) {
        return new LotResponse(
                lot.getId(),
                lot.getName(),
                lot.getLatitude(),
                lot.getLongitude()
        );
    }
}
