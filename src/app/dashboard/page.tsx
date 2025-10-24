"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useOnboardingStore, useAssessmentStore } from "@/lib/store";
import GlobalLayout from "@/components/GlobalLayout";

export default function DashboardPage() {
  const { alias, avatar } = useOnboardingStore();
  const { introversion, moodAnxiety, interests, currentMood } = useAssessmentStore();

  // Calculate introversion score
  const introversionScore = introversion ? 
    Math.round((Object.values(introversion).reduce((sum, value) => sum + value, 0) / (Object.values(introversion).length * 5)) * 100) : 
    null;

  // Calculate mood category from moodAnxiety scores
  const moodCategory = moodAnxiety ? 
    (() => {
      const totalScore = Object.values(moodAnxiety).reduce((sum, value) => sum + value, 0);
      const maxScore = Object.values(moodAnxiety).length * 3; // 3 is max value per question
      const percentage = (totalScore / maxScore) * 100;
      
      if (percentage < 25) return "Stable";
      if (percentage < 50) return "Mild Stress";
      if (percentage < 75) return "Anxious/Low Mood";
      return "High Distress";
    })() : 
    "Stable";

  // Fallback values
  const displayAlias = alias || "Guest";
  const displayAvatar = avatar || "🧑";

  const quickActions = [
    {
      title: "AI Companion",
      description: "Chat with your empathetic AI companion",
      icon: "🤖",
      href: "/ai",
      color: "from-blue-500 to-purple-600"
    },
    {
      title: "Community",
      description: "Connect with introverts globally",
      icon: "🌍",
      href: "/community",
      color: "from-green-500 to-teal-600"
    },
    {
      title: "Peer Chat",
      description: "Private rooms with fellow introverts",
      icon: "👥",
      href: "/peer",
      color: "from-indigo-500 to-blue-600"
    },
    {
      title: "Journal",
      description: "Reflect on your thoughts and feelings",
      icon: "✍️",
      href: "/journal",
      color: "from-orange-500 to-red-600"
    },
    {
      title: "Assessment",
      description: "Take or retake your assessment",
      icon: "🎯",
      href: "/test",
      color: "from-purple-500 to-pink-600"
    }
  ];

  const getMoodEmoji = (mood: string) => {
    switch (mood) {
      case "Stable": return "😌";
      case "Mild Stress": return "😐";
      case "Anxious/Low Mood": return "😟";
      case "High Distress": return "😰";
      default: return "😊";
    }
  };

  return (
    <GlobalLayout>
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-50 dark:from-gray-900 dark:via-purple-900 dark:to-blue-900 p-6">
        <div className="max-w-6xl mx-auto space-y-8">
          {/* Welcome Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl shadow-lg border border-gray-200/50 dark:border-gray-700/50 p-8"
          >
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
                <span className="text-white text-2xl">{displayAvatar}</span>
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                  Welcome back, {displayAlias}! 👋
                </h1>
                <p className="text-gray-600 dark:text-gray-400 text-lg">
                  Ready to continue your journey of self-discovery?
                </p>
              </div>
            </div>
          </motion.div>

          {/* Quick Actions Grid */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="grid md:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {quickActions.map((action, index) => (
              <motion.div
                key={action.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.3 + index * 0.1 }}
                whileHover={{ y: -5 }}
              >
                <Link href={action.href}>
                  <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl shadow-lg border border-gray-200/50 dark:border-gray-700/50 p-6 hover:shadow-xl transition-all duration-300 cursor-pointer">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-r ${action.color} flex items-center justify-center mb-4`}>
                      <span className="text-white text-2xl">{action.icon}</span>
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
                      {action.title}
                    </h3>
                    <p className="text-gray-600 dark:text-gray-400">
                      {action.description}
                    </p>
                  </div>
                </Link>
              </motion.div>
            ))}
          </motion.div>

          {/* Assessment Results */}
          {introversionScore !== null && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="grid md:grid-cols-2 gap-6"
            >
              {/* Mood Today */}
              <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl shadow-lg border border-gray-200/50 dark:border-gray-700/50 p-6">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center">
                  <span className="text-2xl mr-3">{getMoodEmoji(moodCategory)}</span>
                  Mood Today
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600 dark:text-gray-400">Category:</span>
                    <span className="font-medium text-gray-900 dark:text-gray-100">{moodCategory}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600 dark:text-gray-400">Current Mood:</span>
                    <span className="text-2xl">{currentMood}</span>
                  </div>
                </div>
              </div>

              {/* Introversion Score */}
              <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl shadow-lg border border-gray-200/50 dark:border-gray-700/50 p-6">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center">
                  <span className="text-2xl mr-3">🎯</span>
                  Your Profile
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600 dark:text-gray-400">Introversion:</span>
                    <span className="font-medium text-gray-900 dark:text-gray-100">{introversionScore}%</span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                    <div
                      className="bg-gradient-to-r from-purple-500 to-blue-500 h-2 rounded-full transition-all duration-1000"
                      style={{ width: `${introversionScore}%` }}
                    />
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    {interests.length > 0 && (
                      <div>
                        <span className="font-medium">Interests:</span> {interests.join(", ")}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Quick Tips */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
            className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl shadow-lg border border-gray-200/50 dark:border-gray-700/50 p-8"
          >
            <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-6 flex items-center">
              <span className="text-3xl mr-3">💡</span>
              Quick Tips for Introverts
            </h3>
            <div className="grid md:grid-cols-3 gap-6">
              {[
                {
                  tip: "Take breaks between social interactions to recharge your energy.",
                  icon: "🔋"
                },
                {
                  tip: "Practice deep breathing when feeling overwhelmed in social situations.",
                  icon: "🌬️"
                },
                {
                  tip: "Set boundaries and communicate your needs clearly to others.",
                  icon: "🛡️"
                }
              ].map((item, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.6 + index * 0.1 }}
                  className="flex items-start space-x-3"
                >
                  <span className="text-2xl">{item.icon}</span>
                  <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                    {item.tip}
                  </p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </GlobalLayout>
  );
}