UPDATE "Signal"
SET "status" = CASE "outcome"
  WHEN 'TP1' THEN 'TP1_HIT'::"SignalStatus"
  WHEN 'TP2' THEN 'TP2_HIT'::"SignalStatus"
  WHEN 'TP3' THEN 'TP3_HIT'::"SignalStatus"
  WHEN 'STOP_LOSS' THEN 'SL_HIT'::"SignalStatus"
  ELSE 'CLOSED_MANUAL'::"SignalStatus"
END
WHERE "status" = 'COMPLETED';
