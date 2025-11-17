
"use client";

import { useState, useEffect } from 'react';

type AnimatedWordProps = {
  words: string[];
};

export function AnimatedWord({ words }: AnimatedWordProps) {
  const [index, setIndex] = useState(0);
  const [key, setKey] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setIndex((prevIndex) => (prevIndex + 1) % words.length);
      // Change key to re-trigger the animation
      setKey(prevKey => prevKey + 1);
    }, 2000); // Change word every 2 seconds

    return () => clearInterval(interval);
  }, [words.length]);

  return (
      <span key={key} className="block text-primary word-animation">
        {words[index]}
      </span>
  );
}
