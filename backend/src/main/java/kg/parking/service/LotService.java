package kg.parking.service;

import kg.parking.dto.LotResponse;
import kg.parking.dto.SpotResponse;
import kg.parking.entity.SpotStatus;
import kg.parking.repository.ParkingLotRepository;
import kg.parking.repository.ParkingSpotRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class LotService {
    private final ParkingLotRepository parkingLotRepository;
    private final ParkingSpotRepository parkingSpotRepository;

    @Transactional(readOnly = true)
    public List<LotResponse> findAll(){
        return parkingLotRepository.findAll().stream()
                .map(lot -> LotResponse.from(
                        lot,
                        parkingSpotRepository.countByLotId(lot.getId()),
                        parkingSpotRepository.countByLotIdAndStatus(lot.getId(), SpotStatus.FREE)
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<SpotResponse> findSpots(Long lotId){
        if (!parkingLotRepository.existsById(lotId)) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        return parkingSpotRepository.findAllByLotIdOrderById(lotId).stream().map(SpotResponse::from).toList();
    }
}
