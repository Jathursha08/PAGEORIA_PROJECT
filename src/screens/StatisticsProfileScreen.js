import React, {useState} from 'react';
import {Image,Pressable,ScrollView,Text,View} from 'react-native';
import {colors,type,fonts,radius,themedStyles,shadows} from '../constants/theme';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {GENRES} from '../constants/options';
import {getProfile,updateProfile,updateProfilePhoto} from '../database/databaseServices';
import {useFocusData} from '../utils/hooks';
import {useToast} from '../context/ToastContext';
import {validateProfile} from '../utils/validation';
import Button from '../components/Button';
import FormModal from '../components/FormModal';
import {SelectChips,TextField} from '../components/FormFields';
import LoadingView from '../components/LoadingView';
import ErrorBanner from '../components/ErrorBanner';
import {Page} from '../components/ScreenScroll';
import ScreenHeader from '../components/ScreenHeader';
import {t} from '../i18n';
import {pickProfileImage} from '../utils/coverImage';
export default function StatisticsProfileScreen({navigation}){
 const {showToast}=useToast();
 const {data,loading,error,reload}=useFocusData(getProfile,[]);
 const [open,setOpen]=useState(false);const [form,setForm]=useState({display_name:'',intro:'',favourite_genre:''});
 const [errors,setErrors]=useState({});const [saving,setSaving]=useState(false);const [photoBusy,setPhotoBusy]=useState(false);
 const begin=()=>{setForm({display_name:data?.display_name||'',intro:data?.intro||'',favourite_genre:data?.favourite_genre||''});setErrors({});setOpen(true);};
 const change=k=>v=>setForm(f=>({...f,[k]:v}));
 const save=async()=>{const e=validateProfile(form);setErrors(e);if(Object.keys(e).length)return;setSaving(true);try{await updateProfile(form);setOpen(false);await reload();showToast(t('Profile updated'));}catch(err){showToast(err.message,'error');}finally{setSaving(false);}};
 const changePhoto = async () => {
   if(photoBusy)return;
   setPhotoBusy(true);
   try {
     const uri=await pickProfileImage();
     if(!uri)return;
     await updateProfilePhoto(uri);
     await reload();
     showToast('Profile photo updated');
   } catch(err) { showToast(err?.message||'Could not update photo','error'); }
   finally {setPhotoBusy(false);}
 };
 const removePhoto=async()=>{
   setPhotoBusy(true);
   try {await updateProfilePhoto(null); await reload();showToast('Profile photo removed');}
   catch(err){showToast(err?.message||'Could not remove photo','error');}
   finally{setPhotoBusy(false);}
 };
 if(loading&&!data)return <LoadingView/>;
 const name = data?.display_name || t('Reader');
 const initials = name.trim().split(/\s+/).slice(0,2).map(word=>word[0]||'').join('').toUpperCase();
 return <Page><ScreenHeader title={t('Profile')} eyebrow={t('MY READING CORNER')}/>
 <ScrollView contentContainerStyle={styles.content}>
 {error?<ErrorBanner message={error} onRetry={reload}/>:null}
 <View style={styles.hero}>
   <Pressable onPress={changePhoto} disabled={photoBusy} accessibilityRole="button" accessibilityLabel="Change profile picture" style={styles.avatar}>
     {data?.photo_uri ? <Image source={{uri:data.photo_uri}} style={styles.photo} /> : <Text style={styles.initials}>{initials || 'R'}</Text>}
     <View style={styles.camera}><MaterialCommunityIcons name="camera" size={17} color={colors.surface}/></View>
   </Pressable>
   <Pressable onPress={changePhoto} disabled={photoBusy} accessibilityRole="button"><Text style={styles.photoAction}>{photoBusy?'Saving photo…':'Change profile picture'}</Text></Pressable>
   {data?.photo_uri ? <Pressable onPress={removePhoto} disabled={photoBusy} accessibilityRole="button"><Text style={styles.removePhoto}>Remove picture</Text></Pressable> : null}
   <Text style={styles.name}>{name}</Text>
   <Text style={styles.subtitle}>{data?.intro || t('A quiet space for all your favourite stories.')}</Text>
   {data?.favourite_genre?<View style={styles.genre}><MaterialCommunityIcons name="book-heart-outline" size={16} color={colors.primaryText}/><Text style={styles.genreText}>{t(data.favourite_genre)}</Text></View>:null}
   <Button title={t('Edit profile')} icon="pencil-outline" onPress={begin}/>
 </View>
 <Pressable onPress={()=>navigation.navigate('Settings')} style={styles.settingsCard} accessibilityRole="button" accessibilityLabel={t('Theme and settings')}>
   <View style={styles.settingIcon}><MaterialCommunityIcons name="palette-outline" size={23} color={colors.primaryText}/></View>
   <View style={{flex:1}}><Text style={styles.settingTitle}>{t('Theme & preferences')}</Text><Text style={type.small}>{t('Light, dark, language and library tools')}</Text></View>
   <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textSoft}/>
 </Pressable>
 <Pressable onPress={()=>navigation.navigate('Wishlist')} style={styles.settingsCard} accessibilityRole="button" accessibilityLabel="Open wishlist">
   <View style={styles.settingIcon}><MaterialCommunityIcons name="bookmark-multiple-outline" size={23} color={colors.primaryText}/></View>
   <View style={{flex:1}}><Text style={styles.settingTitle}>My Wishlist</Text><Text style={type.small}>Books you want to read</Text></View>
   <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textSoft}/>
 </Pressable>
 <Pressable onPress={()=>navigation.navigate('QuotesReviews',{initialTab:'reviews'})} style={styles.settingsCard} accessibilityRole="button" accessibilityLabel="Open book reviews">
   <View style={styles.settingIcon}><MaterialCommunityIcons name="star-outline" size={23} color={colors.primaryText}/></View>
   <View style={{flex:1}}><Text style={styles.settingTitle}>My Reviews</Text><Text style={type.small}>Your impressions of books</Text></View>
   <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textSoft}/>
 </Pressable>
 <Text style={styles.note}>{t('Your reader profile is stored privately on this device.')}</Text>
 </ScrollView>
 <FormModal visible={open} title={t('Edit profile')} onClose={()=>setOpen(false)} onSave={save} saving={saving}>
 <TextField label={t('Reader name')} required value={form.display_name} onChangeText={change('display_name')} error={errors.display_name}/>
 <TextField label={t('About me')} multiline value={form.intro} onChangeText={change('intro')}/>
 <SelectChips label={t('Favourite genre')} options={GENRES} value={form.favourite_genre} onChange={change('favourite_genre')}/>
 </FormModal></Page>;
}

const styles=themedStyles(()=>({
 content:{paddingHorizontal:20,paddingBottom:125,gap:20},
 hero:{backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1,borderRadius:radius.xl,padding:26,gap:12,alignItems:'center',...shadows.card},
 avatar:{width:88,height:88,borderRadius:44,alignItems:'center',justifyContent:'center',backgroundColor:colors.surfaceTint,borderWidth:2,borderColor:colors.sage},
 photo:{width:84,height:84,borderRadius:42},
 camera:{position:'absolute',bottom:-3,right:-3,backgroundColor:colors.primary,borderRadius:18,padding:7,borderWidth:2,borderColor:colors.surface},
 photoAction:{fontFamily:fonts.sansSemi,fontSize:13,color:colors.primaryText},
 removePhoto:{fontFamily:fonts.sans,fontSize:12,color:colors.danger},
 initials:{fontFamily:fonts.serifBold,fontSize:30,color:colors.primaryText},
 name:{fontFamily:fonts.serif,fontSize:27,lineHeight:36,color:colors.text,textAlign:'center'},
 subtitle:{...type.bodySoft,textAlign:'center',maxWidth:360},
 genre:{flexDirection:'row',gap:8,alignItems:'center',backgroundColor:colors.greenSoft,paddingHorizontal:14,paddingVertical:8,borderRadius:radius.pill},
 genreText:{fontFamily:fonts.sansSemi,fontSize:13,color:colors.primaryText},
 settingsCard:{flexDirection:'row',alignItems:'center',gap:14,padding:16,backgroundColor:colors.surface,borderRadius:radius.lg,borderWidth:1,borderColor:colors.border},
 settingIcon:{width:46,height:46,borderRadius:15,alignItems:'center',justifyContent:'center',backgroundColor:colors.lavender||colors.surfaceTint},
 settingTitle:{fontFamily:fonts.sansSemi,fontSize:16,color:colors.text},
 note:{...type.small,textAlign:'center'}
}));
