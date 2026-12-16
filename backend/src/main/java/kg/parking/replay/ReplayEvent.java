package kg.parking.replay;

import kg.parking.entity.SpotStatus;

record ReplayEvent(Long spotId, SpotStatus status, Double confidence) {
}
