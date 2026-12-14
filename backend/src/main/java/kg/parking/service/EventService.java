package kg.parking.service;

import kg.parking.dto.SpotEvent;
import kg.parking.entity.ParkingSpot;
import kg.parking.repository.ParkingSpotRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class EventService {
    private final ParkingSpotRepository parkingSpotRepository;

    @Transactional
    public boolean apply(SpotEvent event) {
        ParkingSpot parkingSpot = parkingSpotRepository.findByIdAndLotId(event.spotId(), event.lotId()).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        return parkingSpot.applyEvent(event.status(), event.confidence(), event.ts().toInstant());
    }
}
