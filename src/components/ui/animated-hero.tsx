import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, MoveRight } from "lucide-react";
import { Button } from "./button";

function Hero({ onGetStarted }: { onGetStarted: () => void }) {
  const [titleNumber, setTitleNumber] = useState(0);
  const titles = useMemo(
    () => [
      { text: "Track them.", class: "bg-clip-text text-transparent bg-gradient-to-r from-white to-gold" },
      { text: "Refine them.", class: "bg-clip-text text-transparent bg-gradient-to-r from-gold to-yellow-400" },
      { text: "Master them.", class: "bg-clip-text text-transparent bg-gradient-to-r from-yellow-400 to-orange-500" }
    ],
    []
  );

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (titleNumber === titles.length - 1) {
        setTitleNumber(0);
      } else {
        setTitleNumber(titleNumber + 1);
      }
    }, 2500);
    return () => clearTimeout(timeoutId);
  }, [titleNumber, titles]);

  return (
    <div className="w-full">
      <div className="container mx-auto">
        <div className="flex gap-4 py-6 items-center justify-center flex-col">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="inline-flex items-center space-x-2 text-muted-text px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest mb-2 border border-main-text/10 backdrop-blur-sm">
              <span>Smarter Money for a Smarter Generation</span>
            </div>
          </motion.div>
          
          <div className="flex gap-4 flex-col">
            <h1 className="text-6xl md:text-8xl max-w-7xl tracking-tighter text-center font-display font-extrabold text-main-text leading-[1.1] flex flex-col items-center justify-center">
              <span className="whitespace-nowrap mb-2">Habits Shape Wealth.</span>
              <span className="relative flex w-full justify-center overflow-hidden text-center h-[1.2em] md:pb-4 min-w-[1.2em]">
                &nbsp;
                {titles.map((title, index) => (
                  <motion.span
                    key={index}
                    className={`absolute font-extrabold whitespace-nowrap ${title.class}`}
                    initial={{ opacity: 0, y: 100 }}
                    transition={{ type: "spring", stiffness: 50, damping: 15 }}
                    animate={
                      titleNumber === index
                        ? {
                            y: 0,
                            opacity: 1,
                          }
                        : {
                            y: titleNumber > index ? -150 : 150,
                            opacity: 0,
                          }
                    }
                  >
                    {title.text}
                  </motion.span>
                ))}
              </span>
            </h1>

            <p className="text-muted-text text-xl md:text-2xl mb-8 max-w-2xl text-center mx-auto leading-relaxed">
              Fundvora is the ultimate financial hub for teenagers. Track spending, set epic goals, and challenge friends to financial duels.
            </p>
          </div>
          
          <div className="flex flex-col gap-4 items-center justify-center pointer-events-auto">
            <Button 
              size="lg" 
              className="gap-4 bg-gold text-navy-900 hover:bg-gold/90 border-none px-10 py-8 text-xl font-bold rounded-2xl shadow-2xl shadow-gold/20 transition-all hover:scale-105"
              onClick={onGetStarted}
            >
              Launch Terminal <ArrowRight className="w-6 h-6" />
            </Button>
            <p className="text-muted-text/60 text-sm font-medium tracking-wide">
              Get started for free
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export { Hero };
