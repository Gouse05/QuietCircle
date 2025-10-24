"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useOnboardingStore } from "@/lib/store";
import GlobalLayout from "@/components/GlobalLayout";

const avatars = ["🙂", "😎", "😇", "🤔", "😌", "🐼", "🦋", "🌸"];

export default function OnboardingPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const { alias, avatar, consent, setAlias, setAvatar, setConsent } = useOnboardingStore();

  const handleNext = () => {
    if (currentStep < 3) {
      setCurrentStep(currentStep + 1);
    } else {
      // All steps completed, redirect to /test
      router.push("/test");
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return alias.trim().length > 0;
      case 2:
        return avatar.length > 0;
      case 3:
        return consent;
      default:
        return false;
    }
  };

  const stepVariants = {
    enter: {
      x: 300,
      opacity: 0,
    },
    center: {
      x: 0,
      opacity: 1,
    },
    exit: {
      x: -300,
      opacity: 0,
    },
  };

  return (
    <GlobalLayout showSidebar={false}>
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-50 dark:from-gray-900 dark:via-purple-900 dark:to-blue-900 flex items-center justify-center p-6">
        <div className="w-full max-w-2xl mx-auto">
          {/* Progress Bar */}
          <motion.div
            className="mb-12"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="flex justify-center mb-4">
              <div className="flex space-x-4">
                {[1, 2, 3].map((step) => (
                  <div
                    key={step}
                    className={`w-12 h-12 rounded-full flex items-center justify-center text-sm font-semibold transition-all duration-300 ${
                      step <= currentStep
                        ? "bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-lg"
                        : "bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400"
                    }`}
                  >
                    {step}
                  </div>
                ))}
              </div>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <motion.div
                className="bg-gradient-to-r from-purple-500 to-blue-500 h-2 rounded-full"
                initial={{ width: "0%" }}
                animate={{ width: `${(currentStep / 3) * 100}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </motion.div>

          {/* Step Content */}
          <motion.div
            className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-200/50 dark:border-gray-700/50 p-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <AnimatePresence mode="wait">
              {/* Step 1: Pick alias */}
              {currentStep === 1 && (
                <motion.div
                  key="step1"
                  variants={stepVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.3 }}
                  className="text-center space-y-8"
                >
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                  >
                    <div className="text-6xl mb-4">👋</div>
                    <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-3">
                      Choose Your Alias
                    </h2>
                    <p className="text-gray-600 dark:text-gray-400 text-lg">
                      Pick a name that represents you in our community
                    </p>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="space-y-4"
                  >
                    <Input
                      type="text"
                      placeholder="Enter your alias..."
                      value={alias}
                      onChange={(e) => setAlias(e.target.value)}
                      className="text-center text-lg py-4 rounded-xl border-2 focus:border-purple-500"
                      maxLength={20}
                    />
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {alias.length}/20 characters
                    </p>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="flex justify-center"
                  >
                    <Button
                      onClick={handleNext}
                      disabled={!canProceed()}
                      size="lg"
                      className="px-12 py-4 text-lg font-semibold rounded-xl bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600"
                    >
                      Next
                    </Button>
                  </motion.div>
                </motion.div>
              )}

              {/* Step 2: Pick avatar */}
              {currentStep === 2 && (
                <motion.div
                  key="step2"
                  variants={stepVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.3 }}
                  className="text-center space-y-8"
                >
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                  >
                    <div className="text-6xl mb-4">🎭</div>
                    <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-3">
                      Choose Your Avatar
                    </h2>
                    <p className="text-gray-600 dark:text-gray-400 text-lg">
                      Select an emoji that reflects your personality
                    </p>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="grid grid-cols-4 gap-4 max-w-md mx-auto"
                  >
                    {avatars.map((emoji, index) => (
                      <motion.button
                        key={emoji}
                        onClick={() => setAvatar(emoji)}
                        className={`w-20 h-20 text-4xl rounded-xl border-2 transition-all duration-200 hover:scale-110 ${
                          avatar === emoji
                            ? "border-purple-500 bg-purple-100 dark:bg-purple-900/30 scale-110 shadow-lg"
                            : "border-gray-200 dark:border-gray-600 hover:border-purple-300 dark:hover:border-purple-500"
                        }`}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.3 + index * 0.05 }}
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.95 }}
                      >
                        {emoji}
                      </motion.button>
                    ))}
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="flex justify-center space-x-4"
                  >
                    <Button
                      variant="outline"
                      onClick={handleBack}
                      size="lg"
                      className="px-8 py-4 text-lg font-semibold rounded-xl"
                    >
                      Back
                    </Button>
                    <Button
                      onClick={handleNext}
                      disabled={!canProceed()}
                      size="lg"
                      className="px-12 py-4 text-lg font-semibold rounded-xl bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600"
                    >
                      Next
                    </Button>
                  </motion.div>
                </motion.div>
              )}

              {/* Step 3: Consent */}
              {currentStep === 3 && (
                <motion.div
                  key="step3"
                  variants={stepVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.3 }}
                  className="text-center space-y-8"
                >
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                  >
                    <div className="text-6xl mb-4">✅</div>
                    <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-3">
                      Almost There!
                    </h2>
                    <p className="text-gray-600 dark:text-gray-400 text-lg">
                      Please read and confirm the following
                    </p>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="space-y-6"
                  >
                    <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-6 border border-gray-200 dark:border-gray-600">
                      <p className="text-gray-800 dark:text-gray-200 leading-relaxed text-lg">
                        I understand this is not medical advice and conversations are anonymous.
                      </p>
                    </div>

                    <div className="flex items-center justify-center space-x-3">
                      <Checkbox
                        id="consent"
                        checked={consent}
                        onCheckedChange={(checked) => setConsent(checked as boolean)}
                        className="w-6 h-6 border-2 border-gray-400 data-[state=checked]:bg-purple-500 data-[state=checked]:border-purple-500"
                      />
                      <label
                        htmlFor="consent"
                        className="text-lg text-gray-800 dark:text-gray-200 cursor-pointer select-none"
                      >
                        I agree to the terms above
                      </label>
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="flex justify-center space-x-4"
                  >
                    <Button
                      variant="outline"
                      onClick={handleBack}
                      size="lg"
                      className="px-8 py-4 text-lg font-semibold rounded-xl"
                    >
                      Back
                    </Button>
                    <Button
                      onClick={handleNext}
                      disabled={!canProceed()}
                      size="lg"
                      className="px-12 py-4 text-lg font-semibold rounded-xl bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600"
                    >
                      Continue
                    </Button>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </GlobalLayout>
  );
}