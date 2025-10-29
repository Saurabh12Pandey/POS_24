import { Lock, ArrowUpRight } from 'lucide-react';

interface UpgradePromptProps {
  feature: string;
  requiredPlan: 'standard' | 'premium';
  currentPlan: string;
  onUpgrade?: () => void;
}

export default function UpgradePrompt({ feature, requiredPlan, currentPlan, onUpgrade }: UpgradePromptProps) {
  return (
    <div className="bg-gradient-to-br from-gray-50 to-gray-100 border-2 border-gray-200 rounded-xl p-8 text-center">
      <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
        <Lock className="w-8 h-8 text-gray-400" />
      </div>

      <h3 className="text-xl font-bold text-gray-800 mb-2">
        {feature} is Locked
      </h3>

      <p className="text-gray-600 mb-4">
        This feature is available in the <span className="font-bold capitalize">{requiredPlan}</span> plan.
        <br />
        You are currently on the <span className="font-bold capitalize">{currentPlan}</span> plan.
      </p>

      <button
        onClick={onUpgrade}
        className="inline-flex items-center gap-2 px-6 py-3 bg-swiggy-600 text-white rounded-lg font-semibold hover:bg-swiggy-700 transition-colors"
      >
        Upgrade to {requiredPlan}
        <ArrowUpRight className="w-5 h-5" />
      </button>

      <p className="text-xs text-gray-500 mt-4">
        Unlock all features and grow your business
      </p>
    </div>
  );
}

export function FeatureLockedBadge() {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 text-gray-600 text-xs font-medium rounded">
      <Lock className="w-3 h-3" />
      Locked
    </span>
  );
}

export function LimitReachedMessage({ feature, limit, currentPlan }: { feature: string; limit: number; currentPlan: string }) {
  return (
    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
      <div className="flex items-start gap-3">
        <Lock className="w-5 h-5 text-yellow-600 mt-0.5" />
        <div>
          <h4 className="font-semibold text-yellow-800 mb-1">
            Limit Reached
          </h4>
          <p className="text-sm text-yellow-700">
            You've reached the maximum limit of {limit} {feature} in the <span className="font-bold capitalize">{currentPlan}</span> plan.
          </p>
          <button className="mt-2 text-sm font-medium text-yellow-800 hover:text-yellow-900 underline">
            Upgrade to increase limits
          </button>
        </div>
      </div>
    </div>
  );
}