import React, { useMemo, useCallback, forwardRef } from 'react';
import { StyleSheet, View } from 'react-native';
import BottomSheet, { 
  BottomSheetBackdrop, 
  BottomSheetBackdropProps,
  BottomSheetView
} from '@gorhom/bottom-sheet';
import { useTheme } from '../theme/ThemeProvider';

interface AppBottomSheetProps {
  children: React.ReactNode;
  snapPoints?: (string | number)[];
  index?: number;
  onClose?: () => void;
}

export const AppBottomSheet = forwardRef<BottomSheet, AppBottomSheetProps>(({
  children,
  snapPoints = ['25%', '50%', '90%'],
  index = -1,
  onClose,
}, ref) => {
  const { colors, theme } = useTheme();
  
  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        opacity={0.5}
      />
    ),
    []
  );

  return (
    <BottomSheet
      ref={ref}
      index={index}
      snapPoints={snapPoints}
      enablePanDownToClose
      backdropComponent={renderBackdrop}
      onClose={onClose}
      backgroundStyle={{ backgroundColor: colors.surface }}
      handleIndicatorStyle={{ backgroundColor: colors.border }}
    >
      <BottomSheetView style={styles.contentContainer}>
        {children}
      </BottomSheetView>
    </BottomSheet>
  );
});

const styles = StyleSheet.create({
  contentContainer: {
    flex: 1,
    padding: 16,
  },
});
