package kg.parking.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import kg.parking.entity.SpotStatus;

import java.time.OffsetDateTime;

public record SpotEvent(@NotNull Long lotId,
                        @NotNull @Positive Long spotId,
                        @NotNull SpotStatus status,
                        @NotNull @DecimalMin("0.0") @DecimalMax("1.0") Double confidence,
                        @NotNull OffsetDateTime ts) {
}
