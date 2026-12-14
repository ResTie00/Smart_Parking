package kg.parking.controller;

import kg.parking.dto.LotResponse;
import kg.parking.dto.SpotResponse;
import kg.parking.service.LotService;
import kg.parking.service.StreamService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;

@RestController
@RequestMapping("/api/v1/lots")
@RequiredArgsConstructor
public class LotController {
    private final LotService lotService;
    private final StreamService streamService;

    @GetMapping
    public List<LotResponse> findAll(){
        return lotService.findAll();
    }
    @GetMapping("/{lotId}/spots")
    public List<SpotResponse> findSpots(@PathVariable Long lotId){
        return lotService.findSpots(lotId);
    }
    @GetMapping(path = "/{lotId}/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream(@PathVariable Long lotId){
        return streamService.subscribe(lotId);
    }

}
