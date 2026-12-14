package kg.parking.repository;

import kg.parking.entity.ParkingSpot;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ParkingSpotRepository extends JpaRepository<ParkingSpot, Long> {
    Optional<ParkingSpot> findByIdAndLotId(Long id, Long lotId);
    List<ParkingSpot> findAllByLotIdOrderByLabel(Long lotId);
}
