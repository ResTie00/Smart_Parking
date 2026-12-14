package kg.parking.controller;

import kg.parking.dto.LotResponse;
import kg.parking.dto.SpotResponse;
import kg.parking.service.LotService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/lots")
@RequiredArgsConstructor
public class LotController {
    private final LotService lotService;
    @GetMapping
    public List<LotResponse> findAll(){
        return lotService.findAll();
    }
    @GetMapping("/{lotId}/spots")
    public List<SpotResponse> findSpots(@PathVariable Long lotId){
        return lotService.findSpots(lotId);
    }
    // TODO: GET {lotId}/stream (SSE)
}
