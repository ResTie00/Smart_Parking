package kg.parking.dto;

import java.time.OffsetDateTime;

// TODO: валидация
public record SpotEvent(Long lotId, Long spotId, Boolean occupied, Double confidence, OffsetDateTime ts) {}
