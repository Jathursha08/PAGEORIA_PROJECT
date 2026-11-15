import React,{useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {ActivityIndicator,Alert,Pressable,ScrollView,Text,View} from 'react-native';
import {WebView} from 'react-native-webview';
import {File,Directory,Paths} from 'expo-file-system';
import * as Clipboard from 'expo-clipboard';
import {getBookById,createQuote} from '../database/databaseServices';
import {getReaderPosition,saveReaderPosition,getReaderHighlights,addReaderHighlight,removeReaderHighlight} from '../database/readerServices';
import {renderTxtHtml} from './txtHtml';

const COLORS=['#FFE68A','#ACF0BC','#FFC0D8','#B7DDFC','#DCC4FA'];
export default function TxtReaderScreen({navigation,route}) {
 const {bookId}=route.params;
 const [book,setBook]=useState(null),[content,setContent]=useState(''),[annotations,setAnnotations]=useState([]);
 const [savedPos,setSavedPos]=useState(0),[selection,setSelection]=useState(null),[fontSize,setFontSize]=useState(19);
 const [busy,setBusy]=useState(true),[error,setError]=useState('');
 const positionRef=useRef(0), readyRef=useRef(false);
 useEffect(()=>{let active=true;(async()=>{
  try {
   const b=await getBookById(bookId);if(!b?.file_path || !/\.txt$/i.test(b.file_name||b.file_path))throw new Error('Attach a TXT book first.');
   const file=new File(new Directory(Paths.document,'books'),b.file_path);if(!file.exists)throw new Error('Book file is missing.');
   if(file.size>8*1024*1024)throw new Error('TXT reader limit is 8 MB.');
   const [text,pos,marks]=await Promise.all([file.text(),getReaderPosition(bookId),getReaderHighlights(bookId)]);
   if(!active)return;setBook(b);setContent(text);setAnnotations(marks);const p=pos?.format==='txt'?pos.position:0;positionRef.current=p;setSavedPos(p);
  }catch(e){if(active)setError(String(e.message||e));}finally{if(active)setBusy(false);}
 })();return()=>{active=false;};},[bookId]);
 const persist=useCallback(()=>{if(readyRef.current)saveReaderPosition(bookId,'txt',positionRef.current).catch(()=>{});},[bookId]);
 useEffect(()=>{readyRef.current=!!book;return()=>persist();},[book,persist]);
 const html=useMemo(()=>renderTxtHtml(content,annotations,savedPos,fontSize),[content,annotations,savedPos,fontSize]);
 const handleMessage=useCallback(event=>{
   try{const msg=JSON.parse(event.nativeEvent.data);if(msg.type==='selection'&& Number.isInteger(msg.start)&&Number.isInteger(msg.end)&&msg.end>msg.start && msg.end<=content.length){
     if(content.slice(msg.start,msg.end)===msg.text)setSelection(msg);
   }else if(msg.type==='scroll' && Number.isFinite(msg.position)){
     positionRef.current=Math.max(0,Math.floor(msg.position));persist();
   }}catch(e){}
 },[content,persist]);
 const highlight=async color=>{
  if(!selection)return;
  try{await addReaderHighlight(bookId,'txt',selection.start,selection.end,selection.text,color);
   const marks=await getReaderHighlights(bookId);setSavedPos(positionRef.current);setAnnotations(marks);setSelection(null);
  }catch(e){Alert.alert('Highlight failed',String(e.message||e));}
 };
 const copy=async()=>{if(!selection)return;await Clipboard.setStringAsync(selection.text);Alert.alert('Copied','Selected text copied to clipboard.');};
 const quote=async()=>{if(!selection)return;try{await createQuote({book_id:bookId,quote_text:selection.text,author:book?.author||'',date_saved:new Date().toISOString().slice(0,10)});Alert.alert('Saved','Quote added to your collection.');}catch(e){Alert.alert('Could not save quote',String(e.message||e));}};
 if(busy)return <View style={{flex:1,justifyContent:'center'}}><ActivityIndicator/></View>;
 if(error)return <View style={{flex:1,padding:22,justifyContent:'center'}}><Text>{error}</Text><Pressable onPress={()=>navigation.goBack()}><Text style={{marginTop:20,color:'#275EA6'}}>Go back</Text></Pressable></View>;
 return <View style={{flex:1,backgroundColor:'#fffaf0'}}>
 <View style={{paddingTop:10,paddingHorizontal:14,paddingBottom:8,backgroundColor:'#f0e8da',flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
  <Pressable accessibilityRole="button" onPress={()=>{persist();navigation.goBack();}}><Text style={{color:'#275EA6'}}>‹ Back</Text></Pressable>
  <Text numberOfLines={1} style={{maxWidth:'58%',fontWeight:'bold'}}>{book.title}</Text>
  <View style={{flexDirection:'row',gap:16}}><Pressable onPress={()=>setFontSize(s=>Math.max(13,s-2))}><Text>A−</Text></Pressable><Pressable onPress={()=>setFontSize(s=>Math.min(36,s+2))}><Text>A+</Text></Pressable></View>
 </View>
 <WebView key={String(fontSize)+'-'+annotations.map(a=>a.id).join(',')} originWhitelist={['about:blank']} source={{html}} onMessage={handleMessage} javaScriptEnabled
  onShouldStartLoadWithRequest={req=>req.url==='about:blank'} style={{flex:1,backgroundColor:'#fffaf0'}}/>
 {selection ? <View style={{padding:10,backgroundColor:'#f0e8da',gap:8}}>
  <Text numberOfLines={2}>Selected: {selection.text}</Text>
  <ScrollView horizontal contentContainerStyle={{gap:12}}>{COLORS.map(color=><Pressable key={color} accessibilityLabel={'Highlight '+color} onPress={()=>highlight(color)} style={{backgroundColor:color,width:36,height:36,borderRadius:18,borderColor:'#777',borderWidth:1}} />)}</ScrollView>
  <View style={{flexDirection:'row',gap:22}}><Pressable onPress={copy}><Text>Copy</Text></Pressable><Pressable onPress={quote}><Text>Save quote</Text></Pressable><Pressable onPress={()=>setSelection(null)}><Text>Dismiss</Text></Pressable></View>
 </View>:null}
 <View style={{paddingVertical:8,paddingHorizontal:14,flexDirection:'row',justifyContent:'space-between'}}>
  <Text>{annotations.length} highlights</Text><Pressable onPress={()=>{
    if(!annotations.length)return;
    Alert.alert('Remove highlight','Remove your latest highlight?', [{text:'Cancel',style:'cancel'},{text:'Remove',onPress:async()=>{
     try{await removeReaderHighlight(annotations[annotations.length-1].id,bookId);setSavedPos(positionRef.current);setAnnotations(await getReaderHighlights(bookId));}catch(e){Alert.alert('Error',String(e.message||e));}
    }}]);
  }}><Text style={{color:'#275EA6'}}>Undo last highlight</Text></Pressable>
 </View>
 </View>;
}
