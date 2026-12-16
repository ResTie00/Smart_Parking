package kg.parking.replay;

import java.util.List;

record ReplayTimeline(Long lotId, long intervalMs, String source,
                      List<ReplayEvent> initial, List<ReplayFrame> frames) {
}
