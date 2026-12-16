package kg.parking.replay;

import java.util.List;

record ReplayFrame(String frame, List<ReplayEvent> events) {
}
