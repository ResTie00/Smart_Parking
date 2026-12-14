package kg.parking.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;

@Entity
public class ParkingLot {
    @Id
    @GeneratedValue
    private Long id;

    // TODO: поля и связи
}
