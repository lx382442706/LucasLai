import React, { useMemo, forwardRef } from 'react';
import BottomSheet, { BottomSheetProps, BottomSheetView } from '@gorhom/bottom-sheet';
import { useAppTheme } from '../../theme/ThemeProvider';

interface AppBottomSheetProps extends Partial<BottomSheetProps> {
  children: React.ReactNode;
}

export const AppBottomSheet = forwardRef<BottomSheet, AppBottomSheetProps>(
  ({ children, snapPoints, ...props }, ref) => {
    const { colors } = useAppTheme();
    const defaultSnapPoints = useMemo(() => ['25%', '50%', '90%'], []);

    return (
      <BottomSheet
        ref={ref}
        index={-1}
        snapPoints={snapPoints || defaultSnapPoints}
        enablePanDownToClose
        backgroundStyle={{ backgroundColor: colors.surface }}
        handleIndicatorStyle={{ backgroundColor: colors.border }}
        style={{ zIndex: 9999, elevation: 5 }}
        {...props}
      >
        <BottomSheetView style={{ flex: 1, minHeight: 100 }}>
          {children}
        </BottomSheetView>
      </BottomSheet>
    );
  }
);
