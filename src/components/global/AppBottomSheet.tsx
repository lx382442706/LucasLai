import React, { useMemo, forwardRef } from 'react';
import BottomSheet, { BottomSheetProps } from '@gorhom/bottom-sheet';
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
        snapPoints={snapPoints || defaultSnapPoints}
        backgroundStyle={{ backgroundColor: colors.surface }}
        handleIndicatorStyle={{ backgroundColor: colors.border }}
        {...props}
      >
        {children}
      </BottomSheet>
    );
  }
);
