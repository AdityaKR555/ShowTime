import { useEffect, useState } from "react";

// Counts down from `start` seconds to 0. Used for the OTP resend timer.
export default function useCountdown(start = 0) {
  // `start` can be a number or a function that returns one.
  const [seconds, setSeconds] = useState(start);

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setTimeout(() => setSeconds((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  return [seconds, setSeconds];
}
