import { useState } from 'react';
import { Zap } from 'lucide-react';

interface SplashScreenProps {
  onContinue: () => void;
}

export default function SplashScreen({ onContinue }: SplashScreenProps) {
  const [isAnimating, setIsAnimating] = useState(true);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-swiggy-500 via-swiggy-600 to-swiggy-700">
      <div className="text-center">
        <div className={`mb-8 inline-block ${isAnimating ? 'animate-pulse' : ''}`}>
          <div className="flex items-center justify-center gap-3 bg-white rounded-2xl px-8 py-6 shadow-2xl">
            <Zap className="w-12 h-12 text-swiggy-600" />
            <h1 className="text-5xl font-bold text-gray-900">
              AECBYTE <span className="text-swiggy-600">POSH</span>
            </h1>
          </div>
        </div>

        <p className="text-white text-xl mb-8 font-light">
          Point of Sale & Hospitality Management
        </p>

        <button
          onClick={() => {
            setIsAnimating(false);
            setTimeout(onContinue, 300);
          }}
          className="bg-white text-swiggy-600 px-10 py-4 rounded-full font-semibold text-lg hover:bg-swiggy-50 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
        >
          Continue
        </button>
      </div>
    </div>
  );
}