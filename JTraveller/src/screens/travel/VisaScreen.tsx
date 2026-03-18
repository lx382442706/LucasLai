import React from 'react';
import { SkeletonScreen } from '../../components/screens/SkeletonScreen';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { TravelStackParamList } from '../../navigation/TravelStack';

type Props = {
  navigation: NativeStackNavigationProp<TravelStackParamList, 'Visa'>;
};

export const VisaScreen: React.FC<Props> = ({ navigation }) => (
  <SkeletonScreen title="签证查询" navigation={navigation} />
);
