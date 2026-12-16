
import { Model, DataTypes } from "sequelize";

import database from "../config/database";

class User extends Model {
   declare id: number
   declare name: string
   declare password: string
   declare additive: boolean
   declare allergy: string
   declare alcohol: boolean
   declare vegetarian: boolean
   declare vegan: boolean
   declare welfare_tier: number
   declare product_display: boolean
   declare budget: number
}


User.init( {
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
      unique: "user_name_key"
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false
    },
    additive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    allergy: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "",
      comment: "empty string = no allergies"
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
      defaultValue: 1,
      comment: "tier 1 to 4, 5 is bio"
    },
    product_display: {
      type: DataTypes.BOOLEAN,
      allowNull: true,
      defaultValue: false,
      comment: "true = all products displayed, relevant ones are marked"
    },
    budget: {
      type: DataTypes.DECIMAL,
      allowNull: true
    }
  }, {
    sequelize: database,
    tableName: 'user',
    schema: 'public',
    timestamps: true,
    indexes: [
      {
        name: "user_name_key",
        unique: true,
        fields: [
          { name: "name" },
        ]
      },
      {
        name: "user_pkey",
        unique: true,
        fields: [
          { name: "id" },
        ]
      },
    ]
  }
);

export default User;
 
