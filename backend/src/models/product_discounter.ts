
import { Model, DataTypes } from "sequelize";

import database from "../config/database";

class Product_Discounter extends Model {
   declare product_id: number
   declare discounter_id: number
   declare price: number
   declare offer_start: Date
   declare offer_end: Date
}


Product_Discounter.init( {
    product_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      references: {
        model: 'product',
        key: 'id'
      }
    },
    discounter_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      references: {
        model: 'discounter',
        key: 'id'
      }
    },
    price: {
      type: DataTypes.DECIMAL,
      allowNull: false
    },
    offer_start: {
      type: DataTypes.DATEONLY,
      allowNull: true,
      comment: "only for special offers"
    },
    offer_end: {
      type: DataTypes.DATEONLY,
      allowNull: true
    }
  }, {
    sequelize: database,
    tableName: 'product_discounter',
    schema: 'public',
    timestamps: true,
    indexes: [
      {
        name: "product_discounter_pkey",
        unique: true,
        fields: [
          { name: "product_id" },
          { name: "discounter_id" },
        ]
      },
    ]
  }
);

export default Product_Discounter;
 
