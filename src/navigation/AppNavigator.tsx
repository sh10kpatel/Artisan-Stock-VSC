// AppNavigator - Main navigation setup

import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography } from '../theme';
import {
  LoginScreen,
  DashboardScreen,
  InventoryListScreen,
  InventoryDetailScreen,
  InventoryFormScreen,
  RecipeListScreen,
  RecipeFormScreen,
  ProductionScreen,
  SupplierListScreen,
  SupplierFormScreen,
  PurchaseScreen,
  PrepPlannerScreen,
  SettingsScreen,
} from '../screens';
import { RootStackParamList, MainTabParamList } from '../types';
import { useAuthStore } from '../store';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

// Default screen options for stack navigators
const defaultScreenOptions = {
  headerStyle: {
    backgroundColor: colors.card,
  },
  headerTintColor: colors.textPrimary,
  headerTitleStyle: {
    fontWeight: '600' as const,
  },
  contentStyle: {
    backgroundColor: colors.background,
  },
};

// Inventory Stack Navigator
const InventoryStack = () => (
  <Stack.Navigator screenOptions={defaultScreenOptions}>
    <Stack.Screen
      name="InventoryList"
      component={InventoryListScreen}
      options={{ title: 'Inventory' }}
    />
    <Stack.Screen
      name="InventoryDetail"
      component={InventoryDetailScreen}
      options={{ title: 'Item Details' }}
    />
    <Stack.Screen
      name="InventoryForm"
      component={InventoryFormScreen}
      options={({ route }) => ({
        title: route.params?.itemId ? 'Edit Item' : 'Add Item',
      })}
    />
  </Stack.Navigator>
);

// Recipe Stack Navigator
const RecipeStack = () => (
  <Stack.Navigator screenOptions={defaultScreenOptions}>
    <Stack.Screen
      name="RecipeList"
      component={RecipeListScreen}
      options={{ title: 'Recipes' }}
    />
    <Stack.Screen
      name="RecipeForm"
      component={RecipeFormScreen}
      options={({ route }) => ({
        title: route.params?.recipeId ? 'Edit Recipe' : 'Add Recipe',
      })}
    />
  </Stack.Navigator>
);

// More Stack Navigator (Suppliers, Settings, etc.)
const MoreStack = () => (
  <Stack.Navigator screenOptions={defaultScreenOptions}>
    <Stack.Screen
      name="MoreMenu"
      component={MoreMenuScreen}
      options={{ title: 'More' }}
    />
    <Stack.Screen
      name="SupplierList"
      component={SupplierListScreen}
      options={{ title: 'Suppliers' }}
    />
    <Stack.Screen
      name="SupplierForm"
      component={SupplierFormScreen}
      options={({ route }) => ({
        title: route.params?.supplierId ? 'Edit Supplier' : 'Add Supplier',
      })}
    />
    <Stack.Screen
      name="Purchase"
      component={PurchaseScreen}
      options={{ title: 'Record Purchase' }}
    />
    <Stack.Screen
      name="PrepPlanner"
      component={PrepPlannerScreen}
      options={{ title: 'Prep Planner' }}
    />
    <Stack.Screen
      name="Settings"
      component={SettingsScreen}
      options={{ title: 'Settings' }}
    />
  </Stack.Navigator>
);

// More Menu Screen (intermediate navigation)
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { GlowCard } from '../components';
import { spacing } from '../theme';

type MoreNavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface MenuItemProps {
  icon: string;
  title: string;
  subtitle: string;
  onPress: () => void;
}

const MenuItem: React.FC<MenuItemProps> = ({ icon, title, subtitle, onPress }) => (
  <GlowCard style={menuStyles.item} onPress={onPress}>
    <Ionicons name={icon as any} size={28} color={colors.purple} />
    <View style={menuStyles.itemText}>
      <Text style={menuStyles.itemTitle}>{title}</Text>
      <Text style={menuStyles.itemSubtitle}>{subtitle}</Text>
    </View>
    <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
  </GlowCard>
);

const MoreMenuScreen: React.FC = () => {
  const navigation = useNavigation<MoreNavigationProp>();
  
  return (
    <View style={menuStyles.container}>
      <MenuItem
        icon="people-outline"
        title="Suppliers"
        subtitle="Manage your suppliers"
        onPress={() => navigation.navigate('SupplierList')}
      />
      <MenuItem
        icon="cart-outline"
        title="Record Purchase"
        subtitle="Add stock from purchases"
        onPress={() => navigation.navigate('Purchase')}
      />
      <MenuItem
        icon="clipboard-outline"
        title="Prep Planner"
        subtitle="Plan production & shopping list"
        onPress={() => navigation.navigate('PrepPlanner')}
      />
      <MenuItem
        icon="settings-outline"
        title="Settings"
        subtitle="Account & app settings"
        onPress={() => navigation.navigate('Settings')}
      />
    </View>
  );
};

const menuStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.md,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  itemText: {
    flex: 1,
    marginLeft: spacing.md,
  },
  itemTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  itemSubtitle: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
});

// Main Tab Navigator
const MainTabs = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      tabBarIcon: ({ focused, color, size }) => {
        let iconName: string;
        
        switch (route.name) {
          case 'Dashboard':
            iconName = focused ? 'home' : 'home-outline';
            break;
          case 'Inventory':
            iconName = focused ? 'cube' : 'cube-outline';
            break;
          case 'Recipes':
            iconName = focused ? 'restaurant' : 'restaurant-outline';
            break;
          case 'Production':
            iconName = focused ? 'construct' : 'construct-outline';
            break;
          case 'More':
            iconName = focused ? 'menu' : 'menu-outline';
            break;
          default:
            iconName = 'ellipse';
        }
        
        return <Ionicons name={iconName as any} size={size} color={color} />;
      },
      tabBarActiveTintColor: colors.purple,
      tabBarInactiveTintColor: colors.textMuted,
      tabBarStyle: {
        backgroundColor: colors.card,
        borderTopColor: colors.border,
        paddingBottom: 5,
        paddingTop: 5,
        height: 60,
      },
      tabBarLabelStyle: {
        fontSize: 11,
        fontWeight: '500',
      },
      headerShown: false,
    })}
  >
    <Tab.Screen
      name="Dashboard"
      component={DashboardScreen}
      options={{
        headerShown: true,
        headerStyle: { backgroundColor: colors.card },
        headerTintColor: colors.textPrimary,
      }}
    />
    <Tab.Screen name="Inventory" component={InventoryStack} />
    <Tab.Screen name="Recipes" component={RecipeStack} />
    <Tab.Screen
      name="Production"
      component={ProductionScreen}
      options={{
        headerShown: true,
        headerStyle: { backgroundColor: colors.card },
        headerTintColor: colors.textPrimary,
      }}
    />
    <Tab.Screen name="More" component={MoreStack} />
  </Tab.Navigator>
);

// Root Navigator (Auth check)
export const AppNavigator: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuthStore();
  
  if (isLoading) {
    // Show loading screen while checking auth
    return null; // The App.tsx will handle the loading state
  }
  
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!isAuthenticated ? (
        <Stack.Screen name="Login" component={LoginScreen} />
      ) : (
        <Stack.Screen name="MainTabs" component={MainTabs} />
      )}
    </Stack.Navigator>
  );
};

export default AppNavigator;
