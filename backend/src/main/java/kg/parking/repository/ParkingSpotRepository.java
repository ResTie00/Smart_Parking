package kg.parking.repository;

import kg.parking.entity.ParkingSpot;
import kg.parking.entity.SpotStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ParkingSpotRepository extends JpaRepository<ParkingSpot, Long> {
    Optional<ParkingSpot> findByIdAndLotId(Long id, Long lotId);
    List<ParkingSpot> findAllByLotIdOrderById(Long lotId);
    long countByLotId(Long lotId);
    long countByLotIdAndStatus(Long lotId, SpotStatus status);
}
