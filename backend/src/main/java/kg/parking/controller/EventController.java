package kg.parking.controller;

import jakarta.validation.Valid;
import kg.parking.dto.SpotEvent;
import kg.parking.service.EventService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class EventController {
    private final EventService eventService;

    @PostMapping("/events")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public void apply(@Valid @RequestBody SpotEvent event) {
        eventService.apply(event);
    }
}
