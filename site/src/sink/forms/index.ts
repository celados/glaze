import type { TileGroup } from '../types'

import Airlines from './airlines'
import Alerts from './alerts'
import Amenities from './amenities'
import AutoCheckIn from './auto-check-in'
import Bags from './bags'
import Cabin from './cabin'
import Checkout from './checkout'
import FareRange from './fare-range'
import FlightSearch from './flight-search'
import NewPassword from './new-password'
import Nights from './nights'
import Passport from './passport'
import PaymentMethod from './payment-method'
import Promo from './promo'
import Requests from './requests'
import RoomType from './room-type'
import SaveHotel from './save-hotel'
import SeatMap from './seat-map'
import TicketName from './ticket-name'
import Verify from './verify'

export default {
	group: 'forms',
	tiles: [
		{
			id: 'forms-checkout',
			title: 'Pay for the trip.',
			blurb: 'Every field checks itself before you pay.',
			size: 'large',
			uses: ['Button', 'Checkbox', 'Field', 'FieldControl', 'Select'],
			Demo: Checkout,
		},
		{
			id: 'forms-cabin',
			title: 'Choose your cabin.',
			blurb: 'Whole cards select, arrows included.',
			uses: ['Radio'],
			Demo: Cabin,
		},
		{
			id: 'forms-verify',
			title: 'Prove it’s you.',
			blurb: 'Paste or type; it checks itself.',
			tone: 'sky',
			uses: ['Button', 'OTPInput'],
			Demo: Verify,
		},
		{
			id: 'forms-flight-search',
			title: 'Plan the route.',
			blurb: 'Type a city or a code to find airports.',
			size: 'wide',
			tone: 'paper',
			uses: [
				'Button',
				'Combobox',
				'SegmentedControl',
				'createComboboxController',
			],
			Demo: FlightSearch,
		},
		{
			id: 'forms-alerts',
			title: 'Choose your alerts.',
			blurb: 'One parent box checks its whole group.',
			size: 'tall',
			uses: ['Button', 'Checkbox', 'Switch'],
			Demo: Alerts,
		},
		{
			id: 'forms-new-password',
			title: 'Make it strong.',
			blurb: 'Rules tick off as you type.',
			tone: 'paper',
			uses: ['Field', 'PasswordInput'],
			Demo: NewPassword,
		},
		{
			id: 'forms-nights',
			title: 'Stay a little longer.',
			blurb: 'A stepper that clamps to your stay.',
			tone: 'butter',
			uses: ['NumberInput'],
			Demo: Nights,
		},
		{
			id: 'forms-fare-range',
			title: 'Set a price window.',
			blurb: 'Two thumbs frame the fares you want.',
			tone: 'ink',
			uses: ['Slider'],
			Demo: FareRange,
		},
		{
			id: 'forms-seat-map',
			title: 'Pick a seat.',
			blurb: 'Arrow through the cabin, press to choose.',
			size: 'wide',
			uses: ['Button', 'Toggle'],
			Demo: SeatMap,
		},
		{
			id: 'forms-requests',
			title: 'Note for the hotel.',
			blurb: 'Grows with your text and counts it.',
			uses: ['Field', 'FieldControl'],
			Demo: Requests,
		},
		{
			id: 'forms-passport',
			title: 'Add your passport.',
			blurb: 'Drop a scan or browse for one.',
			uses: ['Field', 'FileInput'],
			Demo: Passport,
		},
		{
			id: 'forms-amenities',
			title: 'Must-haves only.',
			blurb: 'Pick several; the trigger sums them up.',
			tone: 'sage',
			uses: ['Field', 'Select'],
			Demo: Amenities,
		},
		{
			id: 'forms-save-hotel',
			title: 'Save it for later.',
			blurb: 'A pressed state that stays put.',
			tone: 'paper',
			uses: ['Toggle'],
			Demo: SaveHotel,
		},
		{
			id: 'forms-ticket-name',
			title: 'Match your passport.',
			blurb: 'Reset brings back the saved name.',
			uses: ['Field', 'FieldControl'],
			Demo: TicketName,
		},
		{
			id: 'forms-promo',
			title: 'Apply a promo code.',
			blurb: 'Bad codes explain themselves inline.',
			tone: 'blueprint',
			uses: ['Button', 'Field', 'FieldControl'],
			Demo: Promo,
		},
		{
			id: 'forms-auto-check-in',
			title: 'Check in on time.',
			blurb: 'Flip it by tap, label or Space.',
			tone: 'signal',
			uses: ['Field', 'Switch'],
			Demo: AutoCheckIn,
		},
		{
			id: 'forms-room-type',
			title: 'Choose a room.',
			blurb: 'Prices ride along in the list.',
			tone: 'paper',
			uses: ['Field', 'Select'],
			Demo: RoomType,
		},
		{
			id: 'forms-bags',
			title: 'Add checked bags.',
			blurb: 'Extras price themselves as you count.',
			uses: ['Checkbox', 'NumberInput'],
			Demo: Bags,
		},
		{
			id: 'forms-payment-method',
			title: 'Pick how to pay.',
			blurb: 'Skipping a required choice gets flagged.',
			tone: 'paper',
			uses: ['Button', 'Field', 'Radio'],
			Demo: PaymentMethod,
		},
		{
			id: 'forms-airlines',
			title: 'Fly who you like.',
			blurb: 'Type to add airlines as chips.',
			uses: ['Combobox', 'Field'],
			Demo: Airlines,
		},
	],
} satisfies TileGroup
