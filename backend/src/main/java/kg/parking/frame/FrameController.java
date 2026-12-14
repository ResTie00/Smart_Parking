package kg.parking.frame;

import jakarta.servlet.http.HttpServletRequest;
import kg.parking.repository.ParkingLotRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.io.InputStream;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class FrameController {

    private static final int MAX_FRAME_SIZE = 1_000_000;

    private final FrameStore frameStore;
    private final ParkingLotRepository parkingLotRepository;

    @PostMapping(value = "/lots/{lotId}/frame", consumes = MediaType.IMAGE_JPEG_VALUE)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void uploadFrame(@PathVariable Long lotId, HttpServletRequest request) throws IOException {
        if (!parkingLotRepository.existsById(lotId)) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Lot not found: " + lotId);

        byte[] jpeg;
        try (InputStream is = request.getInputStream()) {
            jpeg = is.readNBytes(MAX_FRAME_SIZE + 1);
        }

        if (jpeg.length == 0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Empty body");
        if (jpeg.length > MAX_FRAME_SIZE) throw new ResponseStatusException(HttpStatus.CONTENT_TOO_LARGE, "Frame size exceeds 1MB");
        if (!isJpeg(jpeg)) throw new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Invalid JPEG signature");

        frameStore.save(lotId, jpeg);
    }

    @GetMapping(value = "/lots/{lotId}/frame", produces = MediaType.IMAGE_JPEG_VALUE)
    public ResponseEntity<byte[]> getFrame(@PathVariable Long lotId) {
        if (!parkingLotRepository.existsById(lotId)) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Lot not found: " + lotId);

        return frameStore.find(lotId)
                .map(frame -> ResponseEntity.ok()
                        .cacheControl(CacheControl.noStore())
                        .header("X-Frame-Timestamp", frame.receivedAt().toString())
                        .body(frame.jpeg()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Frame not found for lot: " + lotId));
    }

    private boolean isJpeg(byte[] data) {
        return data.length >= 2 && (data[0] & 0xFF) == 0xFF && (data[1] & 0xFF) == 0xD8;
    }
}