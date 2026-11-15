import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { getBookById } from '../database/databaseServices';
import MobilePdfReader from './MobilePdfReader';
export default function PdfReaderScreen({route,navigation}) {
 const [book,setBook]=useState(null);const [error,setError]=useState(null);
 useEffect(()=>{let active=true;getBookById(route.params.bookId).then(b=>{if(active){if(!b?.file_path)setError('PDF file not found.');else setBook(b);}}).catch(e=>active&&setError(e.message));return()=>{active=false;};},[route.params.bookId]);
 if(error)return <View style={{flex:1,justifyContent:'center',padding:24}}><Text onPress={()=>navigation.goBack()}>{error} — Back</Text></View>;
 if(!book)return <View style={{flex:1,justifyContent:'center'}}><ActivityIndicator size="large" /></View>;
 return <MobilePdfReader book={book} onClose={()=>navigation.goBack()} />;
}
