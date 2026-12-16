import { Model, DataTypes } from "sequelize";

import database from "../config/database";

class Product extends Model {
   declare id: number
   declare name: string
   declare kind: string
   declare GTIN: string | null
   declare producer: string | null
   declare alcohol: boolean
   declare vegetarian: boolean
   declare vegan: boolean
   declare welfare_tier: number | null
   declare unit: string
   declare last_update: Date | null
}


Product.init( {
    id: {
      autoIncrement: true,
      autoIncrementIdentity: true,
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: "product_name_key"
    },
    kind: {
      type: DataTypes.STRING,
      allowNull: false
    },
    GTIN: {
      type: DataTypes.STRING(14),
      allowNull: true,
      comment: "Global Trade Item Number"
    },
    producer: {
      type: DataTypes.STRING,
      allowNull: true
    },
    unit: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: "examples: kg, l, number"
    },
    alcohol: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    vegetarian: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    vegan: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    welfare_tier: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "tier 1 to 4, 5 is bio"
    },
    last_update: {
      type: DataTypes.DATEONLY,
      allowNull: true,
      comment: "last consulting date of open food facts"
    }
  }, {
    sequelize: database,
    tableName: 'product',
    schema: 'public',
    timestamps: true,
    indexes: [
      {
        name: "product_name_key",
        unique: true,
        fields: [
          { name: "name" },
        ]
      },
      {
        name: "product_pkey",
        unique: true,
        fields: [
          { name: "id" },
        ]
      },
    ]
  }
)

export default Product;
