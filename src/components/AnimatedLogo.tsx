import { useState, useEffect } from 'react'
import { motion } from 'motion/react'
import badyetMateLogo from 'figma:asset/875dbcfc896bfee320f0bf0bebe70e5ac393614e.png'

interface AnimatedLogoProps {
  isLoading?: boolean
  size?: 'sm' | 'md' | 'lg'
  showLoadingText?: boolean
  headerMode?: boolean // Optimized for header display
}

export function AnimatedLogo({ 
  isLoading = false, 
  size = 'md',
  showLoadingText = false,
  headerMode = false
}: AnimatedLogoProps) {
  const [isHovered, setIsHovered] = useState(false)
  const [pulseCount, setPulseCount] = useState(0)

  // Auto-pulse effect every 8 seconds when not hovered (longer for header mode)
  useEffect(() => {
    if (!isHovered && !isLoading && !headerMode) {
      const interval = setInterval(() => {
        setPulseCount(prev => prev + 1)
      }, 8000)
      return () => clearInterval(interval)
    }
  }, [isHovered, isLoading, headerMode])

  const sizeClasses = {
    sm: 'h-12 w-auto',
    md: 'h-16 w-auto', 
    lg: 'h-24 w-auto'
  }

  const containerVariants = {
    initial: { 
      scale: 1,
      rotate: 0,
      y: 0
    },
    loading: {
      scale: [1, 1.15, 1],
      rotate: [0, 3, -3, 0],
      y: [0, -5, 0],
      transition: {
        duration: 2.5,
        repeat: Infinity,
        ease: "easeInOut",
        times: [0, 0.5, 1]
      }
    },
    hover: {
      scale: 1.1,
      y: -3,
      rotate: 2,
      transition: {
        duration: 0.3,
        ease: "easeOut"
      }
    },
    pulse: {
      scale: [1, 1.12, 1],
      y: [0, -4, 0],
      transition: {
        duration: 0.8,
        ease: "easeInOut"
      }
    },
    tap: {
      scale: 0.92,
      y: 1,
      transition: {
        duration: 0.1
      }
    }
  }

  const glowVariants = {
    initial: { 
      opacity: 0,
      scale: 1
    },
    loading: {
      opacity: [0, 0.4, 0.2, 0.4, 0],
      scale: [1, 1.3, 1.1, 1.3, 1],
      transition: {
        duration: 2.5,
        repeat: Infinity,
        ease: "easeInOut"
      }
    },
    hover: {
      opacity: 0.3,
      scale: 1.2,
      transition: {
        duration: 0.3
      }
    }
  }

  const sparkleVariants = {
    initial: { 
      opacity: 0,
      scale: 0,
      rotate: 0
    },
    animate: {
      opacity: [0, 1, 0.7, 1, 0],
      scale: [0, 1.2, 0.8, 1.2, 0],
      rotate: 360,
      transition: {
        duration: 2,
        repeat: Infinity,
        repeatDelay: 2,
        ease: "easeInOut"
      }
    }
  }

  const phoneWiggleVariants = {
    initial: { rotate: 0 },
    animate: {
      rotate: [0, 5, -5, 3, -3, 0],
      transition: {
        duration: 1.5,
        repeat: Infinity,
        repeatDelay: 4,
        ease: "easeInOut"
      }
    }
  }

  return (
    <div className="relative flex items-center gap-2">
      {/* Main Logo Container */}
      <motion.div
        className="relative cursor-pointer"
        variants={containerVariants}
        initial="initial"
        animate={
          isLoading ? "loading" : 
          isHovered ? "hover" : 
          pulseCount > 0 ? "pulse" : "initial"
        }
        whileHover="hover"
        whileTap="tap"
        onHoverStart={() => setIsHovered(true)}
        onHoverEnd={() => setIsHovered(false)}
        onAnimationComplete={() => {
          if (pulseCount > 0) {
            setPulseCount(0)
          }
        }}
      >
        {/* Multi-layered Glow Effect */}
        <motion.div
          className="absolute inset-0 rounded-full bg-gradient-to-r from-primary/30 to-blue-500/30 blur-lg"
          variants={glowVariants}
          initial="initial"
          animate={
            isLoading ? "loading" : 
            isHovered ? "hover" : "initial"
          }
        />
        <motion.div
          className="absolute inset-0 rounded-full bg-gradient-to-br from-emerald-400/20 to-blue-400/20 blur-md"
          variants={glowVariants}
          initial="initial"
          animate={
            isLoading ? "loading" : 
            isHovered ? "hover" : "initial"
          }
          style={{ animationDelay: '0.3s' }}
        />
        
        {/* Enhanced Sparkle Effects */}
        {(isLoading || (isHovered && !headerMode)) && (
          <>
            {/* Peso symbols floating around */}
            <motion.div
              className="absolute -top-2 -right-2 w-3 h-3 bg-gradient-to-br from-yellow-400 to-yellow-500 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-lg"
              variants={sparkleVariants}
              initial="initial"
              animate="animate"
            >
              ₱
            </motion.div>
            <motion.div
              className="absolute -bottom-2 -left-2 w-2.5 h-2.5 bg-gradient-to-br from-blue-400 to-blue-500 rounded-full shadow-lg"
              variants={sparkleVariants}
              initial="initial"
              animate="animate"
              style={{ animationDelay: '0.7s' }}
            />
            <motion.div
              className="absolute top-1/4 -right-3 w-2 h-2 bg-gradient-to-br from-emerald-400 to-emerald-500 rounded-full shadow-lg"
              variants={sparkleVariants}
              initial="initial"
              animate="animate"
              style={{ animationDelay: '1.4s' }}
            />
            <motion.div
              className="absolute bottom-1/4 -left-3 w-1.5 h-1.5 bg-gradient-to-br from-cyan-400 to-cyan-500 rounded-full shadow-lg"
              variants={sparkleVariants}
              initial="initial"
              animate="animate"
              style={{ animationDelay: '0.3s' }}
            />
            {/* Additional sparkles for more magical effect */}
            <motion.div
              className="absolute top-0 left-1/2 w-1 h-1 bg-white rounded-full shadow-lg"
              variants={sparkleVariants}
              initial="initial"
              animate="animate"
              style={{ animationDelay: '1.8s' }}
            />
          </>
        )}
        
        {/* Logo Image with Character Animation */}
        <motion.div
          className="relative z-10"
          variants={isLoading ? phoneWiggleVariants : undefined}
          initial="initial"
          animate={isLoading ? "animate" : "initial"}
        >
          <motion.img
            src={badyetMateLogo}
            alt="BadyetMate Logo - Your Filipino Budgeting Companion"
            className={`${sizeClasses[size]} object-contain drop-shadow-lg`}
            style={{
              filter: isLoading 
                ? 'brightness(1.15) saturate(1.3) drop-shadow(0 4px 8px rgba(5, 150, 105, 0.3))' 
                : isHovered 
                ? 'brightness(1.1) saturate(1.2) drop-shadow(0 6px 12px rgba(5, 150, 105, 0.2))'
                : 'drop-shadow(0 2px 4px rgba(0, 0, 0, 0.1))'
            }}
          />
        </motion.div>
      </motion.div>

      {/* Enhanced Loading Text Animation */}
      {showLoadingText && isLoading && (
        <motion.div
          className="flex flex-col items-center gap-3 mt-4"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <motion.div
            className="flex items-center gap-2"
            animate={{
              scale: [1, 1.02, 1],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          >
            <motion.span
              className="text-base font-medium bg-gradient-to-r from-primary to-blue-600 bg-clip-text text-transparent"
              animate={{
                opacity: [0.7, 1, 0.7],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut"
              }}
            >
              Preparing BadyetMate
            </motion.span>
          </motion.div>
          
          <div className="flex gap-1.5">
            {[0, 1, 2, 3].map((i) => (
              <motion.div
                key={i}
                className="w-2 h-2 rounded-full bg-gradient-to-r from-primary to-blue-500"
                animate={{
                  scale: [0.5, 1.2, 0.5],
                  opacity: [0.3, 1, 0.3],
                }}
                transition={{
                  duration: 1.2,
                  repeat: Infinity,
                  delay: i * 0.15,
                  ease: "easeInOut"
                }}
              />
            ))}
          </div>
          
          <motion.p
            className="text-xs text-muted-foreground text-center max-w-48"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1 }}
          >
            Your smart Filipino budgeting companion
          </motion.p>
        </motion.div>
      )}
    </div>
  )
}