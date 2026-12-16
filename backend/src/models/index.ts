
// To do: recipe und ingredients importieren.

import Additive from "../models/additive";
import Discounter from "../models/discounter";
import User from "../models/user";
import Inventory from "../models/inventory";
import Household from "../models/household";
import Household_Discounter from "../models/household_discounter";
import Inventory_Product from "./inventory_product";
import Product from "../models/product";
import Product_Additive from "../models/product_additive";
import Product_Discounter from "../models/product_discounter";
import Shopping_list from "../models/shopping_list";
import Shopping_List_Product from "./shopping_list_product";
import User_Household from "./user_household";
import Warning from "../models/warning";
import Refresh_Token from "./refresh_token";

Additive.belongsToMany(Product,
    { as: 'Products', through: Product_Additive, 
        foreignKey: "additive_id", otherKey: "product_id" });
        
Discounter.belongsToMany(Household, { as: 'Households', through: Household_Discounter, foreignKey: "discounter_id", otherKey: "household_id" });
  Discounter.belongsToMany(Product, { as: 'Products', through: Product_Discounter, foreignKey: "discounter_id", otherKey: "product_id" });
  Household.belongsToMany(Discounter, { as: 'Discounters', through: Household_Discounter, foreignKey: "household_id", otherKey: "discounter_id" });
  Household.belongsToMany(User, { as: 'Users', through: User_Household, foreignKey: "household_id", otherKey: "user_id" });
  Inventory.belongsToMany(Product, { as: 'Products', through: Inventory_Product, foreignKey: "inventory_id", otherKey: "product_id" });
  Product.belongsToMany(Additive, { as: 'Additives', through: Product_Additive, foreignKey: "product_id", otherKey: "additive_id" });
  Product.belongsToMany(Discounter, { as: 'Discounters', through: Product_Discounter, foreignKey: "product_id", otherKey: "discounter_id" });
  Product.belongsToMany(Inventory, { as: 'Inventories', through: Inventory_Product, foreignKey: "product_id", otherKey: "inventory_id" });
  Product.belongsToMany(Shopping_list, { as: 'Shopping_lists', through: Shopping_List_Product, foreignKey: "product_id", otherKey: "shopping_list_id" }); 
  Shopping_list.belongsToMany(Product, { as: 'Products', through: Shopping_List_Product, foreignKey:  "shopping_list_id", otherKey: "product_id" });
  User.belongsToMany(Household, { as: 'Households', through: User_Household, foreignKey: "user_id", otherKey: "household_id" });
  Product_Additive.belongsTo(Additive, { as: "Additive", foreignKey: "additive_id"});
  Additive.hasMany(Product_Additive, { as: "Product_Additives", foreignKey: "additive_id"});
  Household_Discounter.belongsTo(Discounter, { as: "Discounter", foreignKey: "discounter_id"});
  Discounter.hasMany(Household_Discounter, { as: "Household_Discounters", foreignKey: "discounter_id"});
  Product_Discounter.belongsTo(Discounter, { as: "Discounter", foreignKey: "discounter_id"});
  Discounter.hasMany(Product_Discounter, { as: "Product_Discounters", foreignKey: "discounter_id"});
  Household_Discounter.belongsTo(Household, { as: "Household", foreignKey: "household_id"});
  Household.hasMany(Household_Discounter, { as: "Household_Discounters", foreignKey: "household_id"});
  Household.belongsTo(Inventory, { as: "Inventory", foreignKey: "inventory_id"});
  Inventory.hasMany(Household, { as: "Households", foreignKey: "inventory_id"});
  User_Household.belongsTo(Household, { as: "Household", foreignKey: "household_id"});
  Household.hasMany(User_Household, { as: "User_Households", foreignKey: "household_id"});
  Inventory_Product.belongsTo(Inventory, { as: "Inventory", foreignKey: "inventory_id"});
  Inventory.hasMany(Inventory_Product, { as: "Inventory_Products", foreignKey: "inventory_id"});
  Shopping_list.belongsTo(Inventory, { as: "Inventory", foreignKey: "inventory_id"});
  Inventory.hasMany(Shopping_list, { as: "Shopping_lists", foreignKey: "inventory_id"});
  Inventory_Product.belongsTo(Product, { as: "Product", foreignKey: "product_id"});
  Product.hasMany(Inventory_Product, { as: "Inventory_Products", foreignKey: "product_id"});
  Product_Additive.belongsTo(Product, { as: "Product", foreignKey: "product_id"});
  Product.hasMany(Product_Additive, { as: "Product_Additives", foreignKey: "product_id"});
  Product_Discounter.belongsTo(Product, { as: "Product", foreignKey: "product_id"});
  Product.hasMany(Product_Discounter, { as: "Product_Discounters", foreignKey: "product_id"});
  Shopping_List_Product.belongsTo(Product, { as: "Product", foreignKey: "product_id"});
  Product.hasMany(Shopping_List_Product, { as: "Shopping_list_products", foreignKey: "product_id"});
  Warning.belongsTo(Product, { as: "Product", foreignKey: "product_id"});
  Product.hasMany(Warning, { as: "Warnings", foreignKey: "product_id"});
  Shopping_List_Product.belongsTo(Shopping_list, { as: "Shopping_list", foreignKey: "shopping_list_id"});
  Shopping_list.hasMany(Shopping_List_Product, { as: "Shopping_list_products", foreignKey: "shopping_list_id"});
  Household.belongsTo(User, { as: "Owner", foreignKey: "owner_id"});        
  User.hasMany(Household, { as: "Household_owner", foreignKey: "owner_id"});
  Inventory.belongsTo(User, { as: "User", foreignKey: "updated_by"});
  User.hasMany(Inventory, { as: "inventories", foreignKey: "updated_by"});
  Refresh_Token.belongsTo(User, { as: "User", foreignKey: "userId"});
  User.hasMany(Refresh_Token, { as: "Refresh_Tokens", foreignKey: "userId"});
  Shopping_list.belongsTo(User, { as: "User", foreignKey: "user_id"});
  User.hasMany(Shopping_list, { as: "Shopping_lists", foreignKey: "user_id"});
  User_Household.belongsTo(User, { as: "User", foreignKey: "user_id"});
  User.hasMany(User_Household, { as: "User_Households", foreignKey: "user_id"});

export {
    Product, Inventory, Inventory_Product, User, Shopping_list, Shopping_List_Product, Discounter,
    Product_Discounter, Additive, Product_Additive, Warning, Household, Household_Discounter, Refresh_Token
}
