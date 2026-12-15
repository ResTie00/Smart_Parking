ALTER TABLE parking_spot
    ADD COLUMN status_since timestamptz;

-- точное время смены статуса для старых строк неизвестно, берём время последнего события
UPDATE parking_spot
SET status_since = updated_at;
