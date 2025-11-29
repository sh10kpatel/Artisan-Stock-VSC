// GlowCard - Card component with purple neon glow effect

import React from 'react';
import { View, StyleSheet, ViewStyle, StyleProp, TouchableOpacity, GestureResponderEvent } from 'react-native';
import { colors, shadows, borderRadius, spacing } from '../theme';

export interface GlowCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  glowColor?: string;
  intensity?: 'low' | 'medium' | 'high';
  onPress?: (event: GestureResponderEvent) => void;
  disabled?: boolean;
}

export const GlowCard: React.FC<GlowCardProps> = ({
  children,
  style,
  glowColor = colors.purple,
  intensity = 'medium',
  onPress,
  disabled = false,
}) => {
  const getShadowStyle = () => {
    const baseOpacity = intensity === 'low' ? 0.2 : intensity === 'high' ? 0.6 : 0.4;
    const baseRadius = intensity === 'low' ? 6 : intensity === 'high' ? 14 : 10;
    
    return {
      shadowColor: glowColor,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: baseOpacity,
      shadowRadius: baseRadius,
      elevation: intensity === 'low' ? 4 : intensity === 'high' ? 10 : 7,
    };
  };

  const cardContent = (
    <View style={[styles.card, getShadowStyle(), style]}>
      {children}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} disabled={disabled} activeOpacity={0.8}>
        {cardContent}
      </TouchableOpacity>
    );
  }

  return cardContent;
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
});

export default GlowCard;
