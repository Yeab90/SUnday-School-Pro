import React, { useEffect, useState } from 'react';
import { Quote, RefreshCw } from 'lucide-react';
import { motion } from 'motion/react';

const VERSES = [
  { text: "For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.", ref: "John 3:16" },
  { text: "I can do all things through Christ which strengtheneth me.", ref: "Philippians 4:13" },
  { text: "Trust in the Lord with all thine heart; and lean not unto thine own understanding.", ref: "Proverbs 3:5" },
  { text: "The Lord is my shepherd; I shall not want.", ref: "Psalm 23:1" },
  { text: "But they that wait upon the Lord shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint.", ref: "Isaiah 40:31" },
  { text: "Be strong and of a good courage, fear not, nor be afraid of them: for the Lord thy God, he it is that doth go with thee; he will not fail thee, nor forsake thee.", ref: "Deuteronomy 31:6" },
  { text: "And we know that all things work together for good to them that love God, to them who are the called according to his purpose.", ref: "Romans 8:28" }
];

export function BibleVerse() {
  const [verse, setVerse] = useState(VERSES[0]);

  useEffect(() => {
    const dayOfYear = Math.floor((new Date().getTime() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
    setVerse(VERSES[dayOfYear % VERSES.length]);
  }, []);

  const refreshVerse = () => {
    const random = Math.floor(Math.random() * VERSES.length);
    setVerse(VERSES[random]);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-br from-blue-600 to-indigo-700 p-6 md:p-8 rounded-3xl text-white shadow-xl shadow-blue-100 relative overflow-hidden group"
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl" />
      <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2 blur-xl" />
      
      <div className="relative z-10">
        <div className="flex justify-between items-start mb-6">
          <div className="p-2 bg-white/20 rounded-xl backdrop-blur-sm">
            <Quote className="w-5 h-5 md:w-6 md:h-6 text-white" />
          </div>
          <button 
            onClick={refreshVerse}
            className="p-2 hover:bg-white/10 rounded-xl transition-all opacity-0 group-hover:opacity-100"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
        
        <p className="text-lg md:text-xl font-medium leading-relaxed mb-4 italic">
          "{verse.text}"
        </p>
        
        <div className="flex items-center gap-2">
          <div className="h-px w-8 bg-white/30" />
          <span className="text-sm font-bold tracking-widest uppercase text-blue-100">
            {verse.ref}
          </span>
        </div>
      </div>
    </motion.div>
  );
}
