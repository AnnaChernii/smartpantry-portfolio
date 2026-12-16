
import { Model, DataTypes } from "sequelize";

import database from "../config/database";

class Inventory_Product extends Model {
   declare inventory_id: number
   declare product_id: number
   declare storage: string | null
   declare default_amount: number | null
   declare amount: number
   declare fill_level: string | null
   declare best_before: Date | null
}


Inventory_Product.init( {
    inventory_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      references: {
        model: 'inventory',
        key: 'id'
      }
    },
    product_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      references: {
        model: 'product',
        key: 'id'
      }
    },
    storage: {
      type: DataTypes.STRING,
      allowNull: true
    },
    default_amount: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "for recurring purchase"
    },
    amount: {
      type: DataTypes.DECIMAL,
      allowNull: false
    },
    fill_level: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: "leer, niedrig, halb voll, voll"
    },
    best_before: {
      type: DataTypes.DATEONLY,
      allowNull: true
    }
  }, {
    sequelize: database,
    tableName: 'inventory_product',
    schema: 'public',
    timestamps: true,
    indexes: [
      {
        name: "inventory_product_pkey",
        unique: true,
        fields: [
          { name: "product_id" },
          { name: "inventory_id" },
        ]
      },
    ]
  }
);

export default Inventory_Product;
