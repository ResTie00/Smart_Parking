package kg.parking.entity;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Entity
@Table(name = "parking_spot")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ParkingSpot {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "lot_id")
    private ParkingLot lot;
    @Column(nullable = false)
    private String label;
    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private SpotStatus status;
    private Double confidence;
    private Instant updatedAt;
    @Column(name = "status_since")
    private Instant statusSince;
    @Column(name = "pos_x")
    private Double posX;

    @Column(name = "pos_y")
    private Double posY;

    public boolean applyEvent(SpotStatus status, Double confidence, Instant ts) {
        if (updatedAt != null && !ts.isAfter(updatedAt)) {
            return false;
        }
        SpotStatus oldStatus = this.status;
        this.confidence = confidence;
        this.updatedAt = ts;
        this.status = status;

        boolean changed = this.status != oldStatus;
        if (changed) {
            this.statusSince = ts;
        }
        return changed;
    }
}
