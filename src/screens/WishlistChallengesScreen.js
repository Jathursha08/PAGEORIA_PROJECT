import React, { useState } from 'react';
import { ScrollView, Text, View, Pressable } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, type } from '../constants/theme';
import { GENRES } from '../constants/options';
import { createWishlistItem, deleteWishlistItem, getWishlist, updateWishlistItem } from '../database/databaseServices';
import { useFocusData } from '../utils/hooks';
import { validateWishlist } from '../utils/validation';
import { confirmDelete } from '../utils/confirm';
import { useToast } from '../context/ToastContext';
import Button from '../components/Button';
import EmptyState from '../components/EmptyState';
import ErrorBanner from '../components/ErrorBanner';
import FormModal from '../components/FormModal';
import { SelectChips, TextField } from '../components/FormFields';
import LoadingView from '../components/LoadingView';
import { Page } from '../components/ScreenScroll';
import ScreenHeader from '../components/ScreenHeader';
import SearchBar from '../components/SearchBar';
import { t } from '../i18n';
const blankWish = () => ({ title:'', author:'', genre:'', reason:'', total_pages:'' });
export default function WishlistChallengesScreen({ navigation }) {
  const { showToast } = useToast();
  const [search,setSearch]=useState('');
  const [open,setOpen]=useState(false);
  const [form,setForm]=useState(blankWish());
  const [editingId,setEditingId]=useState(null);
  const [errors,setErrors]=useState({});
  const [saving,setSaving]=useState(false);
  const {data,loading,error,reload}=useFocusData(()=>getWishlist({search}),[search]);
  const newWish=()=>{setForm(blankWish());setEditingId(null);setErrors({});setOpen(true);};
  const editWish=w=>{setForm({title:w.title,author:w.author,genre:w.genre,reason:w.reason||'',total_pages:w.total_pages?String(w.total_pages):''});setEditingId(w.id);setErrors({});setOpen(true);};
  const change=k=>v=>setForm(old=>({...old,[k]:v}));
  const save=async()=>{
    const e=validateWishlist(form);setErrors(e);if(Object.keys(e).length)return;
    setSaving(true);
    try {if(editingId)await updateWishlistItem(editingId,form);else await createWishlistItem(form);setOpen(false);await reload();showToast(t('Wishlist updated'));}
    catch(err){showToast(err.message||t('Could not save the item.'),'error');}
    finally{setSaving(false);}
  };
  const remove=id=>confirmDelete({title:t('Remove from wishlist?'),message:t('This book will be removed from your reading wishlist.'),confirmLabel:t('Remove'),onConfirm:async()=>{try{await deleteWishlistItem(id);setOpen(false);reload();showToast(t('Removed from wishlist'));}catch(err){showToast(err.message,'error');}}});
  if(loading&&!data)return <LoadingView/>;
  return <Page><ScreenHeader title={t('Wishlist')} eyebrow={t('SANCTUARY REGISTRY')}/>
    <ScrollView contentContainerStyle={{paddingHorizontal:20,paddingBottom:120,gap:12}} keyboardShouldPersistTaps="handled">
      {error?<ErrorBanner message={error} onRetry={reload}/>:null}
      <Button title={t('Add to Wishlist')} icon="bookmark-plus-outline" onPress={newWish}/>
      <SearchBar value={search} onChangeText={setSearch} placeholder={t('Search title, author, genre…')}/>
      {data?.length===0?<EmptyState icon="bookmark-outline" title={t('Your wishlist is empty')} message={t('Save the books you hope to read someday.')} actionLabel={t('Add a book')} onAction={newWish}/>:null}
      {(data||[]).map(w=><View key={w.id} style={{padding:16,backgroundColor:colors.surface,borderRadius:14,borderWidth:1,borderColor:colors.border,gap:6}}>
        <Text style={type.label}>{t(w.genre)}</Text><Text style={type.h3}>{w.title}</Text><Text style={type.bodySoft}>{w.author}</Text>
        {w.reason?<Text style={type.bodySoft}>{w.reason}</Text>:null}
        <View style={{flexDirection:'row',gap:10,flexWrap:'wrap'}}>
          <Button title={t('Move to Bookshelf')} small variant="secondary" onPress={()=>navigation.navigate('AddEditBook',{wishlistId:w.id,prefill:{title:w.title,author:w.author,genre:w.genre,total_pages:w.total_pages,description:w.reason||''}})}/>
          <Button title={t('Edit')} small variant="secondary" onPress={()=>editWish(w)}/>
          <Button title={t('Delete')} small variant="secondary" onPress={()=>remove(w.id)}/>
        </View>
      </View>)}
    </ScrollView>
    <FormModal visible={open} title={editingId?t('Edit Wishlist Item'):t('Add to Wishlist')} onClose={()=>setOpen(false)} onSave={save} saving={saving} onDelete={editingId?()=>remove(editingId):undefined}>
      <TextField label={t('Book title')} required value={form.title} onChangeText={change('title')} error={errors.title}/>
      <TextField label={t('Author')} required value={form.author} onChangeText={change('author')} error={errors.author}/>
      <SelectChips label={t('Genre')} required options={GENRES} value={form.genre} onChange={change('genre')} error={errors.genre}/>
      <TextField label={t('Why do you want to read it?')} multiline value={form.reason} onChangeText={change('reason')}/>
      <TextField label={t('Estimated pages')} keyboardType="number-pad" value={form.total_pages} onChangeText={change('total_pages')} error={errors.total_pages}/>
    </FormModal>
  </Page>;
}
