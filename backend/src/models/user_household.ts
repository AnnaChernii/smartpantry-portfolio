
import { Model, DataTypes } from "sequelize";

import database from "../config/database";

class User_Household extends Model {
   declare user_id: number
   declare household_id: number
}


User_Household.init( {
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      references: {
        model: 'user',
        key: 'id'
      }
    },
    household_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      references: {
        model: 'household',
        key: 'id'
      }
    }
  }, {
    sequelize: database,
    tableName: 'user_household',
    schema: 'public',
    timestamps: false,
    indexes: [
      {
        name: "user_household_pkey",
        unique: true,
        fields: [
          { name: "user_id" },
          { name: "household_id" },
        ]
      },
    ]



  }
);

export default User_Household;
 
