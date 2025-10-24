"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useOnboardingStore } from "@/lib/store";
import GlobalLayout from "@/components/GlobalLayout";

const avatars = ["🙂", "😎", "😇", "🤔", "😌", "🐼", "🦋", "🌸"];

export default function SettingsPage() {
  const { alias, avatar, setAlias, setAvatar } = useOnboardingStore();
  const [notifications, setNotifications] = useState({
    email: true,
    push: false,
    weekly: true
  });

  const handleNotificationChange = (key: string, value: boolean) => {
    setNotifications(prev => ({
      ...prev,
      [key]: value
    }));
  };

  return (
    <GlobalLayout>
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-50 dark:from-gray-900 dark:via-purple-900 dark:to-blue-900 p-6">
        <div className="max-w-4xl mx-auto space-y-8">
          {/* Profile Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl shadow-lg border border-gray-200/50 dark:border-gray-700/50 p-8"
          >
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-6 flex items-center">
              <span className="text-3xl mr-3">👤</span>
              Profile Settings
            </h2>
            
            <div className="space-y-6">
              {/* Alias */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Display Name
                </label>
                <Input
                  type="text"
                  value={alias}
                  onChange={(e) => setAlias(e.target.value)}
                  placeholder="Enter your alias..."
                  className="max-w-md"
                  maxLength={20}
                />
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  {alias.length}/20 characters
                </p>
              </div>

              {/* Avatar Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  Avatar
                </label>
                <div className="grid grid-cols-4 gap-4 max-w-md">
                  {avatars.map((emoji) => (
                    <motion.button
                      key={emoji}
                      onClick={() => setAvatar(emoji)}
                      className={`w-16 h-16 text-3xl rounded-xl border-2 transition-all duration-200 hover:scale-110 ${
                        avatar === emoji
                          ? "border-purple-500 bg-purple-100 dark:bg-purple-900/30 scale-110 shadow-lg"
                          : "border-gray-200 dark:border-gray-600 hover:border-purple-300 dark:hover:border-purple-500"
                      }`}
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      {emoji}
                    </motion.button>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>

          {/* Theme Settings */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl shadow-lg border border-gray-200/50 dark:border-gray-700/50 p-8"
          >
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-6 flex items-center">
              <span className="text-3xl mr-3">🎨</span>
              Appearance
            </h2>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Dark Mode</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Switch between light and dark themes
                  </p>
                </div>
                <Button
                  variant="outline"
                  onClick={() => {
                    document.documentElement.classList.toggle('dark');
                  }}
                  className="px-6"
                >
                  Toggle Theme
                </Button>
              </div>
            </div>
          </motion.div>

          {/* Notification Settings */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl shadow-lg border border-gray-200/50 dark:border-gray-700/50 p-8"
          >
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-6 flex items-center">
              <span className="text-3xl mr-3">🔔</span>
              Notifications
            </h2>
            
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Email Notifications</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Receive updates and tips via email
                  </p>
                </div>
                <Checkbox
                  checked={notifications.email}
                  onCheckedChange={(checked) => handleNotificationChange('email', checked as boolean)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Push Notifications</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Get notified about new features and updates
                  </p>
                </div>
                <Checkbox
                  checked={notifications.push}
                  onCheckedChange={(checked) => handleNotificationChange('push', checked as boolean)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Weekly Summary</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Receive a weekly summary of your progress
                  </p>
                </div>
                <Checkbox
                  checked={notifications.weekly}
                  onCheckedChange={(checked) => handleNotificationChange('weekly', checked as boolean)}
                />
              </div>
            </div>
          </motion.div>

          {/* Privacy & Security */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl shadow-lg border border-gray-200/50 dark:border-gray-700/50 p-8"
          >
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-6 flex items-center">
              <span className="text-3xl mr-3">🔒</span>
              Privacy & Security
            </h2>
            
            <div className="space-y-4">
              <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">Data Privacy</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  Your conversations are anonymous and encrypted. We never share your personal information.
                </p>
                <Button variant="outline" size="sm">
                  View Privacy Policy
                </Button>
              </div>

              <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">Account Security</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  Your account is secure with industry-standard encryption.
                </p>
                <Button variant="outline" size="sm">
                  Export Data
                </Button>
              </div>
            </div>
          </motion.div>

          {/* Save Changes */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.8 }}
            className="flex justify-end"
          >
            <Button
              size="lg"
              className="px-8 py-3 text-lg font-semibold rounded-xl bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600"
            >
              Save Changes
            </Button>
          </motion.div>
        </div>
      </div>
    </GlobalLayout>
  );
}






