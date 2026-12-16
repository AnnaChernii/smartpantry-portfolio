
import { Model, DataTypes } from "sequelize";

import database from "../config/database";

class Household_Discounter extends Model {
   declare household_id: number
   declare discounter_id: number
}


Household_Discounter.init( {
    household_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      references: {
        model: 'household',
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
    }
  }, {
    sequelize: database,
    tableName: 'household_discounter',
    schema: 'public',
    timestamps: true,
    indexes: [
      {
        name: "household_discounter_pkey",
        unique: true,
        fields: [
          { name: "household_id" },
          { name: "discounter_id" },
        ]
      },
    ]
  }
);

export default Household_Discounter;
 
