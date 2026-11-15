import React from 'react';
import { Text, View } from 'react-native';
export default function PdfReaderScreen({navigation}) { return <View style={{padding:30}}><Text onPress={()=>navigation.goBack()}>Use the Open button on Book Details to open PDF reader.</Text></View>; }
