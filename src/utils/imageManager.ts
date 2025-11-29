// Image Manager - handles local image storage for ArtisanStock

import * as FileSystem from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';

// Directory for storing app images  
const getImageDir = () => {
  const docDir = (FileSystem as any).documentDirectory;
  return docDir ? `${docDir}images/` : '';
};

/**
 * Ensure the images directory exists
 */
export const ensureImageDirectory = async (): Promise<void> => {
  const imageDir = getImageDir();
  if (!imageDir) return;
  const dirInfo = await (FileSystem as any).getInfoAsync(imageDir);
  if (!dirInfo.exists) {
    await (FileSystem as any).makeDirectoryAsync(imageDir, { intermediates: true });
  }
};

/**
 * Generate a unique filename for an image
 */
const generateImageFilename = (extension: string = 'jpg'): string => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  return `img_${timestamp}_${random}.${extension}`;
};

/**
 * Get file extension from URI
 */
const getFileExtension = (uri: string): string => {
  const match = uri.match(/\.(\w+)$/);
  return match ? match[1] : 'jpg';
};

/**
 * Copy an image to app's local storage
 * @param sourceUri - The source URI of the image (from picker)
 * @returns The new local file path, or null if failed
 */
export const copyImageToLocal = async (sourceUri: string): Promise<string | null> => {
  try {
    await ensureImageDirectory();
    
    const imageDir = getImageDir();
    if (!imageDir) return null;
    
    const extension = getFileExtension(sourceUri);
    const filename = generateImageFilename(extension);
    const destinationUri = `${imageDir}${filename}`;
    
    await (FileSystem as any).copyAsync({
      from: sourceUri,
      to: destinationUri,
    });
    
    return destinationUri;
  } catch (error) {
    console.error('Error copying image to local storage:', error);
    return null;
  }
};

/**
 * Delete an image from local storage
 * @param imagePath - The local file path to delete
 */
export const deleteLocalImage = async (imagePath: string | null): Promise<void> => {
  if (!imagePath) return;
  
  try {
    const fileInfo = await (FileSystem as any).getInfoAsync(imagePath);
    if (fileInfo.exists) {
      await (FileSystem as any).deleteAsync(imagePath);
    }
  } catch (error) {
    console.error('Error deleting local image:', error);
  }
};

/**
 * Pick an image from the device gallery
 * @returns The local file path of the copied image, or null if cancelled/failed
 */
export const pickImage = async (): Promise<string | null> => {
  try {
    // Request permission
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (!permissionResult.granted) {
      console.log('Permission to access gallery was denied');
      return null;
    }
    
    // Launch image picker
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    
    if (result.canceled || !result.assets || result.assets.length === 0) {
      return null;
    }
    
    const pickedUri = result.assets[0].uri;
    
    // Try to copy to local storage, fallback to original URI if fails
    try {
      const localPath = await copyImageToLocal(pickedUri);
      return localPath || pickedUri;
    } catch (copyError) {
      console.log('Could not copy image, using original URI:', copyError);
      return pickedUri;
    }
  } catch (error) {
    console.error('Error picking image:', error);
    return null;
  }
};

/**
 * Take a photo with the camera
 * @returns The local file path of the copied image, or null if cancelled/failed
 */
export const takePhoto = async (): Promise<string | null> => {
  try {
    // Request permission
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
    
    if (!permissionResult.granted) {
      console.log('Permission to access camera was denied');
      return null;
    }
    
    // Launch camera
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    
    if (result.canceled || !result.assets || result.assets.length === 0) {
      return null;
    }
    
    const capturedUri = result.assets[0].uri;
    
    // Try to copy to local storage, fallback to original URI if fails
    try {
      const localPath = await copyImageToLocal(capturedUri);
      return localPath || capturedUri;
    } catch (copyError) {
      console.log('Could not copy image, using original URI:', copyError);
      return capturedUri;
    }
  } catch (error) {
    console.error('Error taking photo:', error);
    return null;
  }
};

/**
 * Check if an image file exists
 */
export const imageExists = async (imagePath: string | null): Promise<boolean> => {
  if (!imagePath) return false;
  
  try {
    const fileInfo = await (FileSystem as any).getInfoAsync(imagePath);
    return fileInfo.exists;
  } catch (error) {
    return false;
  }
};