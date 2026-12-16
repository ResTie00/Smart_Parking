package kg.parking.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class SpaController {

    @GetMapping({"/lots/{lotId}", "/lots/{lotId}/spots/{spotId}"})
    public String index() {
        return "forward:/index.html";
    }
}
