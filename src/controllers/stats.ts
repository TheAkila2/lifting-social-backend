import { Request, Response } from 'express'
import { Athlete } from '../models/athlete'
import { Story } from '../models/story'
import { Event } from '../models/event'
import { Product } from '../models/product'
import { User } from '../models/user'

export async function getStats(req: Request, res: Response) {
  try {
    // Get counts from each collection
    const [
      athleteCount,
      storyCount,
      eventCount,
      productCount,
      userCount,
      totalMedals,
    ] = await Promise.all([
      Athlete.countDocuments(),
      Story.countDocuments(),
      Event.countDocuments(),
      Product.countDocuments(),
      User.countDocuments(),
      // Calculate total medals from athletes
      Athlete.aggregate([
        {
          $group: {
            _id: null,
            gold: { $sum: '$medals.gold' },
            silver: { $sum: '$medals.silver' },
            bronze: { $sum: '$medals.bronze' },
          },
        },
      ]),
    ])

    const medals = totalMedals[0] || { gold: 0, silver: 0, bronze: 0 }
    const totalMedalCount = medals.gold + medals.silver + medals.bronze

    // Calculate total views from stories
    const storyViews = await Story.aggregate([
      {
        $group: {
          _id: null,
          totalViews: { $sum: '$views' },
        },
      },
    ])

    const totalStoryViews = storyViews[0]?.totalViews || 0

    res.json({
      athletes: athleteCount,
      stories: storyCount,
      events: eventCount,
      products: productCount,
      users: userCount,
      medals: {
        total: totalMedalCount,
        gold: medals.gold,
        silver: medals.silver,
        bronze: medals.bronze,
      },
      storyViews: totalStoryViews,
    })
  } catch (err) {
    console.error('Error fetching stats:', err)
    res.status(500).json({ error: 'Failed to fetch stats' })
  }
}
